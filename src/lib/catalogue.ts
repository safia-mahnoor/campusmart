import "server-only";
import { createHash } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { query, sql } from "@/db";
import { filtersSchema, type Filters } from "./validation";
import {
  AppError,
  type Product,
  type Vendor,
  type Category,
  type Review,
} from "./types";
export function parseFilters(
  input: Record<string, string | string[] | undefined>,
): Filters {
  const data = Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
  for (const key of ["min", "max", "cursor"]) if (!data[key]) delete data[key];
  return filtersSchema.parse(data);
}
const cursorSchema = z.object({
  v: z.literal(1),
  id: z.uuid(),
  price: z.number().int().nonnegative(),
  date: z.iso.datetime(),
  key: z.string().length(16),
});
const fingerprint = (f: Filters) =>
  createHash("sha256")
    .update(JSON.stringify([f.q, f.category, f.min, f.max, f.sort]))
    .digest("hex")
    .slice(0, 16);
function decodeCursor(value: string, f: Filters) {
  try {
    const c = cursorSchema.parse(
      JSON.parse(Buffer.from(value, "base64url").toString()),
    );
    if (c.key !== fingerprint(f)) throw new Error();
    return c;
  } catch {
    throw new AppError(
      400,
      "INVALID_CURSOR",
      "The page cursor is invalid. Start from the first page.",
    );
  }
}
const productColumns = sql`p.*,v.name AS vendor_name,v.slug AS vendor_slug,c.name AS category_name,c.path AS category_path,coalesce(im.url,'/images/books.png') AS image_url,coalesce(rv.rating,0)::float8 AS rating,coalesce(rv.review_count,0)::int AS review_count`;
const productJoins = sql`JOIN vendors v ON v.id=p.vendor_id JOIN categories c ON c.id=p.category_id LEFT JOIN LATERAL(SELECT url FROM product_images WHERE product_id=p.id ORDER BY position,id LIMIT 1)im ON true LEFT JOIN LATERAL(SELECT avg(rating)::float8 AS rating,count(*)::int AS review_count FROM reviews WHERE product_id=p.id)rv ON true`;
export async function searchProducts(f: Filters, limit = 12) {
  const clauses = [
    sql`p.status='published' AND p.deleted_at IS NULL AND v.status='approved'`,
  ];
  if (f.q)
    clauses.push(
      sql`(p.title ILIKE ${"%" + f.q + "%"} OR p.description ILIKE ${"%" + f.q + "%"})`,
    );
  if (f.category)
    clauses.push(
      sql`(c.path=${f.category} OR c.path LIKE ${f.category + "/%"})`,
    );
  if (f.min !== undefined)
    clauses.push(sql`p.price_cents>=${Math.round(f.min * 100)}`);
  if (f.max !== undefined)
    clauses.push(sql`p.price_cents<=${Math.round(f.max * 100)}`);
  if (f.page > 1 && !f.cursor)
    throw new AppError(
      400,
      "CURSOR_REQUIRED",
      "Use Next page so the page includes its cursor.",
    );
  if (f.cursor) {
    const c = decodeCursor(f.cursor, f);
    clauses.push(
      f.sort === "newest"
        ? sql`(p.created_at,p.id)<(${c.date}::timestamptz,${c.id}::uuid)`
        : f.sort === "price-asc"
          ? sql`(p.price_cents,p.id)>(${c.price},${c.id}::uuid)`
          : sql`(p.price_cents,p.id)<(${c.price},${c.id}::uuid)`,
    );
  }
  const order =
    f.sort === "price-asc"
      ? sql`p.price_cents ASC,p.id ASC`
      : f.sort === "price-desc"
        ? sql`p.price_cents DESC,p.id DESC`
        : sql`p.created_at DESC,p.id DESC`;
  const rows = await query<Product & Record<string, unknown>>(
    sql`SELECT ${productColumns} FROM products p ${productJoins} WHERE ${sql.join(clauses, sql` AND `)} ORDER BY ${order} LIMIT ${limit + 1}`,
  );
  const hasNext = rows.length > limit;
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  const nextCursor =
    hasNext && last
      ? Buffer.from(
          JSON.stringify({
            v: 1,
            id: last.id,
            price: last.price_cents,
            date: new Date(last.created_at).toISOString(),
            key: fingerprint(f),
          }),
        ).toString("base64url")
      : null;
  return { items, nextCursor };
}
export async function cachedProducts(f: Filters) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("products");
  return searchProducts(f);
}
export async function getCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  return query<Category & Record<string, unknown>>(
    sql`SELECT * FROM categories ORDER BY path`,
  );
}
export async function getProduct(id: string) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("products", `product:${id}`);
  return (
    (
      await query<Product & Record<string, unknown>>(
        sql`SELECT ${productColumns} FROM products p ${productJoins} WHERE p.id=${id}::uuid AND p.status='published' AND p.deleted_at IS NULL AND v.status='approved'`,
      )
    )[0] ?? null
  );
}
export async function getVendors() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("vendors");
  return query<Vendor & Record<string, unknown>>(
    sql`SELECT v.*,count(p.id)::int AS product_count FROM vendors v LEFT JOIN products p ON p.vendor_id=v.id AND p.status='published' AND p.deleted_at IS NULL WHERE v.status='approved' GROUP BY v.id ORDER BY v.name`,
  );
}
export async function getVendor(slug: string) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("vendors", "products", `vendor:${slug}`);
  const vendor = (
    await query<Vendor & Record<string, unknown>>(
      sql`SELECT * FROM vendors WHERE slug=${slug} AND status='approved'`,
    )
  )[0];
  if (!vendor) return null;
  const products = await query<Product & Record<string, unknown>>(
    sql`SELECT ${productColumns} FROM products p ${productJoins} WHERE p.vendor_id=${vendor.id}::uuid AND p.status='published' AND p.deleted_at IS NULL ORDER BY p.created_at DESC,p.id DESC LIMIT 40`,
  );
  return { vendor, products };
}
export async function getReviews(id: string) {
  return query<Review & Record<string, unknown>>(
    sql`SELECT r.*,u.name FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.product_id=${id}::uuid ORDER BY r.created_at DESC,r.id DESC LIMIT 30`,
  );
}
