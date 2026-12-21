"use server";
import { randomUUID, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag, updateTag } from "next/cache";
import { ZodError } from "zod";
import { db, query, sql } from "@/db";
import { createSession, destroySession, apiUser } from "@/lib/auth";
import {
  loginSchema,
  registerSchema,
  productSchema,
  reservationSchema,
  reviewSchema,
  orderStatusSchema,
  uuid,
  cents,
  safeNext,
} from "@/lib/validation";
import { reserveProduct, changeOrderStatus } from "@/lib/reservations";
import { saveImages, cleanupImages } from "@/lib/storage";
import { AppError, type ActionState, type Role } from "@/lib/types";
function formValues(form: FormData) {
  return Object.fromEntries(
    [...form.entries()].filter(([, v]) => typeof v === "string"),
  );
}
function failure(error: unknown): ActionState {
  if (error instanceof ZodError)
    return {
      ok: false,
      message: error.issues[0]?.message ?? "Check the form fields.",
      fieldErrors: error.flatten().fieldErrors,
    };
  if (error instanceof AppError) return { ok: false, message: error.message };
  if (
    typeof error === "object" &&
    error &&
    "code" in error &&
    error.code === "23505"
  )
    return {
      ok: false,
      message:
        "This record already exists. Check your email, review or product details.",
    };
  console.error(
    JSON.stringify({
      level: "error",
      event: "server_action",
      message: error instanceof Error ? error.message : "Unexpected error",
    }),
  );
  return { ok: false, message: "Something went wrong. Please try again." };
}
function log(name: string, start: number) {
  console.info(
    JSON.stringify({
      level: "info",
      event: "server_action",
      action: name,
      durationMs: Number((performance.now() - start).toFixed(2)),
    }),
  );
}
async function vendorFor(userId: string) {
  const v = (
    await query<
      { id: string; slug: string; status: string } & Record<string, unknown>
    >(sql`SELECT * FROM vendors WHERE owner_id=${userId}::uuid`)
  )[0];
  if (!v) throw new AppError(403, "NO_STORE", "Create a vendor profile first.");
  return v;
}
function invalidate(id: string, slug: string, immediate = true) {
  for (const tag of ["products", "vendors", `product:${id}`, `vendor:${slug}`])
    if (immediate) updateTag(tag);
    else revalidateTag(tag, "max");
  revalidatePath("/vendor/products");
}
export async function loginAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const start = performance.now();
  let next = "/account";
  try {
    const data = loginSchema.parse(formValues(form));
    const key = createHash("sha256").update(data.email).digest("hex");
    const limit = (
      await query<{ attempts: number } & Record<string, unknown>>(
        sql`INSERT INTO login_attempts(key) VALUES(${key}) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN login_attempts.window_start<now()-interval '15 minutes' THEN 1 ELSE login_attempts.attempts+1 END,window_start=CASE WHEN login_attempts.window_start<now()-interval '15 minutes' THEN now() ELSE login_attempts.window_start END RETURNING attempts`,
      )
    )[0];
    if (limit.attempts > 6)
      throw new AppError(
        429,
        "RATE_LIMIT",
        "Too many login attempts. Wait 15 minutes before trying again.",
      );
    const user = (
      await query<
        { id: string; password_hash: string; role: Role } & Record<
          string,
          unknown
        >
      >(sql`SELECT id,password_hash,role FROM users WHERE email=${data.email}`)
    )[0];
    if (!user || !(await bcrypt.compare(data.password, user.password_hash)))
      throw new AppError(
        401,
        "INVALID_LOGIN",
        "Email or password is incorrect.",
      );
    await createSession(user.id, user.role);
    await query(sql`DELETE FROM login_attempts WHERE key=${key}`);
    next = form.get("next")
      ? safeNext(data.next)
      : user.role === "vendor"
        ? "/vendor/dashboard"
        : user.role === "admin"
          ? "/admin"
          : "/account";
  } catch (error) {
    return failure(error);
  } finally {
    log("login", start);
  }
  redirect(next);
}
export async function registerAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const start = performance.now();
  let userId = "";
  let role: Role = "buyer";
  let next = "/account";
  try {
    const data = registerSchema.parse(formValues(form));
    const hash = await bcrypt.hash(data.password, 12);
    role = data.role;
    userId = randomUUID();
    await db.transaction(async (tx) => {
      await tx.execute(
        sql`INSERT INTO users(id,email,password_hash,name,role) VALUES(${userId}::uuid,${data.email},${hash},${data.name},${data.role})`,
      );
      if (data.role === "vendor") {
        const slug =
          (data.vendorName ?? data.name)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .slice(0, 48) +
          "-" +
          randomUUID().slice(0, 8);
        await tx.execute(
          sql`INSERT INTO vendors(owner_id,slug,name,description) VALUES(${userId}::uuid,${slug},${data.vendorName},'New campus store awaiting approval.')`,
        );
      }
    });
    await createSession(userId, role);
    next = data.next
      ? safeNext(data.next)
      : role === "vendor"
        ? "/vendor/dashboard"
        : "/account";
  } catch (error) {
    return failure(error);
  } finally {
    log("register", start);
  }
  redirect(next);
}
export async function logoutAction() {
  await destroySession();
  redirect("/");
}
export async function saveProductAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const start = performance.now();
  let target = "";
  try {
    const user = await apiUser("vendor");
    const vendor = await vendorFor(user.id);
    const data = productSchema.parse({
      ...formValues(form),
      id: form.get("id") || undefined,
      publishNow: form.get("publishNow") === "on",
    });
    if (data.status === "published" && vendor.status !== "approved")
      throw new AppError(
        403,
        "PENDING_APPROVAL",
        "Your store needs admin approval before publishing. You can save a draft.",
      );
    if (
      data.id &&
      !(
        await query(
          sql`SELECT id FROM products WHERE id=${data.id}::uuid AND vendor_id=${vendor.id}::uuid AND deleted_at IS NULL`,
        )
      ).length
    )
      throw new AppError(404, "NOT_FOUND", "Product not found.");
    if (
      !(
        await query(
          sql`SELECT id FROM categories WHERE id=${data.categoryId}::uuid`,
        )
      ).length
    )
      throw new AppError(
        400,
        "INVALID_CATEGORY",
        "Choose an existing category.",
      );
    const uploads = await saveImages(
      form
        .getAll("images")
        .filter((v): v is File => v instanceof File && v.size > 0),
    );
    const id = data.id ?? randomUUID();
    try {
      await db.transaction(async (tx) => {
        if (data.id)
          await tx.execute(
            sql`UPDATE products SET title=${data.title},description=${data.description},category_id=${data.categoryId}::uuid,price_cents=${cents(data.price)},stock=${data.stock},status=${data.status},updated_at=now() WHERE id=${id}::uuid AND vendor_id=${vendor.id}::uuid AND deleted_at IS NULL`,
          );
        else
          await tx.execute(
            sql`INSERT INTO products(id,vendor_id,category_id,title,description,price_cents,stock,status) VALUES(${id}::uuid,${vendor.id}::uuid,${data.categoryId}::uuid,${data.title},${data.description},${cents(data.price)},${data.stock},${data.status})`,
          );
        if (uploads.length) {
          await tx.execute(
            sql`DELETE FROM product_images WHERE product_id=${id}::uuid`,
          );
          for (const [i, image] of uploads.entries())
            await tx.execute(
              sql`INSERT INTO product_images(product_id,url,position) VALUES(${id}::uuid,${image.url},${i})`,
            );
        } else if (!data.id)
          await tx.execute(
            sql`INSERT INTO product_images(product_id,url,position) VALUES(${id}::uuid,'/images/notebook.png',0)`,
          );
      });
    } catch (error) {
      await cleanupImages(uploads);
      throw error;
    }
    invalidate(id, vendor.slug, data.publishNow || !data.id);
    target = "/vendor/products";
  } catch (error) {
    return failure(error);
  } finally {
    log("save_product", start);
  }
  redirect(target);
}
export async function deleteProductAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const user = await apiUser("vendor");
    const v = await vendorFor(user.id);
    const id = uuid.parse(form.get("id"));
    const found = await query(
      sql`UPDATE products SET deleted_at=now(),status='draft',updated_at=now() WHERE id=${id}::uuid AND vendor_id=${v.id}::uuid AND deleted_at IS NULL RETURNING id`,
    );
    if (!found.length)
      throw new AppError(404, "NOT_FOUND", "Product not found.");
    invalidate(id, v.slug);
    return { ok: true, message: "Listing removed." };
  } catch (error) {
    return failure(error);
  }
}
export async function wishlistAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const user = await apiUser("buyer");
    const id = uuid.parse(form.get("productId"));
    if (
      !(
        await query(
          sql`SELECT p.id FROM products p JOIN vendors v ON v.id=p.vendor_id WHERE p.id=${id}::uuid AND p.status='published' AND p.deleted_at IS NULL AND v.status='approved'`,
        )
      ).length
    )
      throw new AppError(404, "NOT_FOUND", "Product not found.");
    const removed = await query(
      sql`DELETE FROM wishlist_items WHERE user_id=${user.id}::uuid AND product_id=${id}::uuid RETURNING product_id`,
    );
    if (!removed.length)
      await query(
        sql`INSERT INTO wishlist_items VALUES(${user.id}::uuid,${id}::uuid) ON CONFLICT DO NOTHING`,
      );
    revalidatePath("/account/wishlist");
    return {
      ok: true,
      message: removed.length ? "Removed from wishlist." : "Saved to wishlist.",
    };
  } catch (error) {
    return failure(error);
  }
}
export async function reserveAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  let destination = "";
  try {
    const data = reservationSchema.parse(formValues(form));
    const { requireSession } = await import("@/lib/auth");
    const user = await requireSession(`/products/${data.productId}`);
    const order = await reserveProduct(user, data);
    updateTag("products");
    updateTag(`product:${data.productId}`);
    destination = `/account/orders/${order.id}`;
  } catch (error) {
    if (typeof error === "object" && error && "digest" in error) throw error;
    return failure(error);
  }
  redirect(destination);
}
export async function reviewAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const user = await apiUser("buyer");
    const data = reviewSchema.parse(formValues(form));
    const eligible = await query(
      sql`SELECT 1 FROM orders o JOIN order_items i ON i.order_id=o.id WHERE o.buyer_id=${user.id}::uuid AND o.status='completed' AND i.product_id=${data.productId}::uuid LIMIT 1`,
    );
    if (!eligible.length)
      throw new AppError(
        403,
        "PURCHASE_REQUIRED",
        "Only buyers with a completed order can review this product.",
      );
    await query(
      sql`INSERT INTO reviews(product_id,user_id,rating,body) VALUES(${data.productId}::uuid,${user.id}::uuid,${data.rating},${data.body})`,
    );
    updateTag("products");
    updateTag(`product:${data.productId}`);
    revalidatePath(`/products/${data.productId}`);
    return { ok: true, message: "Your review has been posted." };
  } catch (error) {
    return failure(error);
  }
}
export async function orderStatusAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const user = await apiUser();
    const data = orderStatusSchema.parse(formValues(form));
    await changeOrderStatus(user, data.orderId, data.status);
    updateTag("products");
    revalidatePath("/vendor/orders");
    revalidatePath("/account/orders");
    return { ok: true, message: "Order status updated." };
  } catch (error) {
    return failure(error);
  }
}
export async function vendorProfileAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const user = await apiUser("vendor");
    const vendor = await vendorFor(user.id);
    const name = String(form.get("name") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    if (name.length < 3 || name.length > 80 || description.length > 1500)
      throw new AppError(
        400,
        "INVALID_PROFILE",
        "Use a name of 3–80 characters and a description up to 1,500 characters.",
      );
    await query(
      sql`UPDATE vendors SET name=${name},description=${description} WHERE id=${vendor.id}::uuid AND owner_id=${user.id}::uuid`,
    );
    updateTag("vendors");
    updateTag("products");
    updateTag(`vendor:${vendor.slug}`);
    return { ok: true, message: "Store profile saved." };
  } catch (error) {
    return failure(error);
  }
}
export async function moderateVendorAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const user = await apiUser("admin");
    const id = uuid.parse(form.get("vendorId"));
    const status = String(form.get("status"));
    if (!["approved", "suspended"].includes(status))
      throw new AppError(
        400,
        "INVALID_STATUS",
        "Choose approved or suspended.",
      );
    await db.transaction(async (tx) => {
      const v = (
        await tx.execute<{ slug: string }>(
          sql`UPDATE vendors SET status=${status} WHERE id=${id}::uuid RETURNING slug`,
        )
      ).rows[0];
      if (!v) throw new AppError(404, "NOT_FOUND", "Vendor not found.");
      await tx.execute(
        sql`INSERT INTO audit_log(actor_id,action,target_id) VALUES(${user.id}::uuid,${"vendor_" + status},${id})`,
      );
    });
    updateTag("vendors");
    updateTag("products");
    revalidatePath("/admin/vendors");
    return { ok: true, message: `Vendor ${status}.` };
  } catch (error) {
    return failure(error);
  }
}
export async function moderateListingAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const user = await apiUser("admin");
    const id = uuid.parse(form.get("productId"));
    const result = await query(
      sql`UPDATE products SET status='draft',deleted_at=now() WHERE id=${id}::uuid RETURNING id`,
    );
    if (!result.length)
      throw new AppError(404, "NOT_FOUND", "Listing not found.");
    await query(
      sql`INSERT INTO audit_log(actor_id,action,target_id) VALUES(${user.id}::uuid,'listing_removed',${id})`,
    );
    updateTag("products");
    updateTag(`product:${id}`);
    revalidatePath("/admin/reports");
    return { ok: true, message: "Listing removed." };
  } catch (error) {
    return failure(error);
  }
}
export async function moderateReviewAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  try {
    const user = await apiUser("admin");
    const id = uuid.parse(form.get("reviewId"));
    const result = await query<
      { product_id: string } & Record<string, unknown>
    >(sql`DELETE FROM reviews WHERE id=${id}::uuid RETURNING product_id`);
    if (!result.length)
      throw new AppError(404, "NOT_FOUND", "Review not found.");
    await query(
      sql`INSERT INTO audit_log(actor_id,action,target_id) VALUES(${user.id}::uuid,'review_removed',${id})`,
    );
    updateTag("products");
    updateTag(`product:${result[0].product_id}`);
    revalidatePath("/admin/reports");
    return { ok: true, message: "Review removed." };
  } catch (error) {
    return failure(error);
  }
}
