import "./env.mjs";
import pg from "pg";
import { randomUUID } from "node:crypto";
import { SignJWT } from "jose";
export const base = process.env.BASE_URL ?? "http://localhost:3000";
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export async function cookieFor(email) {
  const result = await pool.query("SELECT id,role FROM users WHERE email=$1", [
    email,
  ]);
  if (!result.rowCount)
    throw new Error("Seed account not found; run npm run setup.");
  const user = result.rows[0];
  const sid = randomUUID();
  await pool.query(
    "INSERT INTO sessions(id,user_id,expires_at)VALUES($1,$2,now()+interval '1 hour')",
    [sid, user.id],
  );
  const token = await new SignJWT({ role: user.role, sid })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuer("campusmart")
    .setAudience("campusmart-web")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(process.env.SESSION_SECRET));
  return { cookie: "campusmart_session=" + token, userId: user.id, sid };
}
export async function fixtureProduct(stock = 1) {
  const id = randomUUID();
  const vendor = (
    await pool.query(
      "SELECT id FROM vendors WHERE status='approved' ORDER BY id LIMIT 1",
    )
  ).rows[0];
  const category = (
    await pool.query("SELECT id FROM categories ORDER BY id LIMIT 1")
  ).rows[0];
  await pool.query(
    "INSERT INTO products(id,vendor_id,category_id,title,description,price_cents,stock,status)VALUES($1,$2,$3,$4,'Temporary automated test fixture.',12345,$5,'published')",
    [id, vendor.id, category.id, "Test calculus find " + id.slice(0, 8), stock],
  );
  await pool.query(
    "INSERT INTO product_images(product_id,url,position)VALUES($1,'/images/books.png',0)",
    [id],
  );
  return id;
}
export async function cleanProduct(id) {
  const orders = (
    await pool.query(
      "SELECT DISTINCT order_id FROM order_items WHERE product_id=$1",
      [id],
    )
  ).rows.map((x) => x.order_id);
  if (orders.length) {
    await pool.query("DELETE FROM order_items WHERE order_id=ANY($1::uuid[])", [
      orders,
    ]);
    await pool.query("DELETE FROM orders WHERE id=ANY($1::uuid[])", [orders]);
  }
  await pool.query("DELETE FROM wishlist_items WHERE product_id=$1", [id]);
  await pool.query("DELETE FROM reviews WHERE product_id=$1", [id]);
  await pool.query("DELETE FROM product_images WHERE product_id=$1", [id]);
  await pool.query("DELETE FROM products WHERE id=$1", [id]);
  await fetch(base + "/api/revalidate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-revalidate-secret": process.env.REVALIDATE_SECRET,
    },
    body: JSON.stringify({ tag: "products" }),
  }).catch(() => {});
}
export async function reserve(
  productId,
  cookie,
  requestId = randomUUID(),
  quantity = 1,
  origin = base,
) {
  return fetch(base + "/api/orders/reserve", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      Cookie: cookie,
    },
    body: JSON.stringify({ productId, requestId, quantity }),
  });
}
