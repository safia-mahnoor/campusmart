import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import pg from "pg";
config({ path: ".env.local", quiet: true });
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
let productId: string;
let email: string;
let title: string;
test.beforeAll(async () => {
  productId = randomUUID();
  email = `e2e-${randomUUID()}@campusmart.test`;
  title = "Calculus test " + productId.slice(0, 8);
  const vendor = (
    await pool.query(
      "SELECT id FROM vendors WHERE status='approved' ORDER BY id LIMIT 1",
    )
  ).rows[0];
  const category = (
    await pool.query("SELECT id FROM categories ORDER BY id LIMIT 1")
  ).rows[0];
  await pool.query(
    "INSERT INTO products(id,vendor_id,category_id,title,description,price_cents,stock,status)VALUES($1,$2,$3,$4,'A fresh automated campus test product.',25000,4,'published')",
    [productId, vendor.id, category.id, title],
  );
  await pool.query(
    "INSERT INTO product_images(product_id,url,position)VALUES($1,'/images/books.png',0)",
    [productId],
  );
});
test.afterAll(async () => {
  const orders = (
    await pool.query("SELECT order_id FROM order_items WHERE product_id=$1", [
      productId,
    ])
  ).rows.map((x) => x.order_id);
  if (orders.length) {
    await pool.query("DELETE FROM order_items WHERE order_id=ANY($1::uuid[])", [
      orders,
    ]);
    await pool.query("DELETE FROM orders WHERE id=ANY($1::uuid[])", [orders]);
  }
  await pool.query("DELETE FROM product_images WHERE product_id=$1", [
    productId,
  ]);
  await pool.query("DELETE FROM products WHERE id=$1", [productId]);
  await pool.query(
    "DELETE FROM sessions WHERE user_id IN(SELECT id FROM users WHERE email=$1)",
    [email],
  );
  await pool.query("DELETE FROM users WHERE email=$1", [email]);
  await pool.end();
  await fetch(
    (process.env.BASE_URL ?? "http://localhost:3000") + "/api/revalidate",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-revalidate-secret": process.env.REVALIDATE_SECRET ?? "",
      },
      body: JSON.stringify({ tag: "products" }),
    },
  ).catch(() => {});
});
test("visitor browses, registers, returns to product, reserves and views own order", async ({
  page,
}) => {
  await page.goto("/products?q=" + encodeURIComponent(title));
  await page
    .getByRole("heading", { name: title, exact: true })
    .getByRole("link")
    .click();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Reserve item" }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByLabel("Your name").fill("Campus Test Buyer");
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill(email);
  await page.locator('input[name="password"]:visible').fill("CampusTest12345!");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(page).toHaveURL("/products/" + productId);
  await page.getByRole("button", { name: "Reserve item" }).click();
  await expect(page).toHaveURL(/\/account\/orders\/[a-f0-9-]+/);
  await expect(
    page.getByRole("heading", { name: "Your campus reservation" }),
  ).toBeVisible();
  await expect(
    page.getByText("reserved", { exact: true }).first(),
  ).toBeVisible();
});
