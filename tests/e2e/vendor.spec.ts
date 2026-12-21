import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import pg from "pg";
import path from "node:path";
config({ path: ".env.local", quiet: true });
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const title = "Campus upload test " + randomUUID().slice(0, 8);
test.afterAll(async () => {
  const products = (
    await pool.query("SELECT id FROM products WHERE title=$1", [title])
  ).rows;
  for (const p of products) {
    await pool.query("DELETE FROM product_images WHERE product_id=$1", [p.id]);
    await pool.query("DELETE FROM products WHERE id=$1", [p.id]);
  }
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
test("vendor uploads an image, creates a product and immediately publishes a changed price", async ({
  page,
}) => {
  await page.goto("/login");
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill("vendor@campusmart.test");
  await page.locator('input[name="password"]:visible').fill("Campus12345!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/vendor/dashboard");
  await page.goto("/vendor/products/new");
  await page.locator('input[name="title"]:visible').fill(title);
  await page
    .locator('textarea[name="description"]:visible')
    .fill(
      "A real image upload and production cache invalidation demonstration.",
    );
  await page.locator('input[name="price"]:visible').fill("500.25");
  await page.locator('input[name="stock"]:visible').fill("3");
  await page.locator('select[name="status"]:visible').selectOption("published");
  await page
    .locator('input[type="file"]:visible')
    .setInputFiles(path.join(process.cwd(), "public/images/books.png"));
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Create product", exact: true })
    .click();
  await expect(page).toHaveURL("/vendor/products");
  const row = page.getByRole("row").filter({ hasText: title });
  const href = await row
    .getByRole("link", { name: "Public page", exact: true })
    .getAttribute("href");
  expect(href).toBeTruthy();
  await page.goto(href!);
  await expect(page.locator(".detail-price:visible")).toContainText("500.25");
  await page
    .locator(".detail-image img:visible")
    .evaluate((img) => (img as HTMLImageElement).decode());
  await page.screenshot({ path: "docs/evidence/screenshots/cache-before.png" });
  const result = await page.request.get(
    "/api/products?q=" + encodeURIComponent(title),
  );
  const body = await result.json();
  expect(body.data[0].image_url).toMatch(/^\/uploads\/.+\.webp$/);
  const image = await page.request.get(body.data[0].image_url);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toContain("image/webp");
  const id = href!.split("/").pop();
  await page.goto(`/vendor/products/${id}/edit`);
  await page.locator('input[name="price"]:visible').fill("625.50");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page).toHaveURL("/vendor/products");
  await page.goto(href!);
  await expect(page.locator(".detail-price:visible")).toContainText("625.5");
  await page
    .locator(".detail-image img:visible")
    .evaluate((img) => (img as HTMLImageElement).decode());
  await page.screenshot({ path: "docs/evidence/screenshots/cache-after.png" });
});
