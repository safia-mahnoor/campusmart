import { test, expect } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { config } from "dotenv";
import pg from "pg";
config({ path: ".env.local", quiet: true });
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const title = "Image batch test " + randomUUID().slice(0, 8);
test.afterAll(async () => {
  const rows = (
    await pool.query("SELECT id FROM products WHERE title=$1", [title])
  ).rows;
  for (const row of rows) {
    const images = (
      await pool.query("SELECT url FROM product_images WHERE product_id=$1", [
        row.id,
      ])
    ).rows;
    await pool.query("DELETE FROM product_images WHERE product_id=$1", [
      row.id,
    ]);
    await pool.query("DELETE FROM products WHERE id=$1", [row.id]);
    for (const image of images)
      if (/^\/uploads\/[a-f0-9-]+\.webp$/.test(image.url))
        await unlink(
          path.join(process.cwd(), "data/uploads", path.basename(image.url)),
        ).catch(() => {});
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
test("five large photos are prepared below the free-host request limit and all render", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.addInitScript(() => {
    const sizes: number[] = [];
    Object.defineProperty(window, "preparedPhotoSizes", { value: sizes });
    const original = FormData.prototype.append;
    FormData.prototype.append = function (
      name: string,
      value: string | Blob,
      filename?: string,
    ) {
      if (name === "images" && value instanceof File) sizes.push(value.size);
      if (value instanceof Blob)
        Reflect.apply(original, this, [
          name,
          value,
          filename ?? (value instanceof File ? value.name : "blob"),
        ]);
      else Reflect.apply(original, this, [name, value]);
    };
  });
  const buffer = await sharp(randomBytes(1000 * 1000 * 3), {
    raw: { width: 1000, height: 1000, channels: 3 },
  })
    .png()
    .toBuffer();
  expect(buffer.length * 5).toBeGreaterThan(4.5 * 1024 * 1024);
  expect(buffer.length).toBeLessThan(5 * 1024 * 1024);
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
    .fill("Temporary five-picture compression and upload verification.");
  await page.locator('input[name="price"]:visible').fill("1200");
  await page.locator('input[name="stock"]:visible').fill("2");
  await page.locator('select[name="status"]:visible').selectOption("published");
  await page.locator('input[type="file"]:visible').setInputFiles(
    Array.from({ length: 5 }, (_, i) => ({
      name: `large-${i}.png`,
      mimeType: "image/png",
      buffer,
    })),
  );
  await page.getByRole("checkbox").check();
  const submitted = page.waitForRequest(
    (request) =>
      request.method() === "POST" &&
      request.url().includes("/vendor/products/new"),
  );
  await page
    .getByRole("button", { name: "Create product", exact: true })
    .click();
  await submitted;
  await expect(page).toHaveURL("/vendor/products");
  const sizes = await page.evaluate(() =>
    (
      window as unknown as { preparedPhotoSizes: number[] }
    ).preparedPhotoSizes.slice(-5),
  );
  expect(sizes).toHaveLength(5);
  expect(sizes.every((size) => size > 0 && size <= 500 * 1024)).toBe(true);
  const sentImageBytes = sizes.reduce((sum, size) => sum + size, 0);
  expect(sentImageBytes).toBeLessThanOrEqual(2500 * 1024);
  const product = (
    await pool.query("SELECT id FROM products WHERE title=$1", [title])
  ).rows[0];
  const images = (
    await pool.query(
      "SELECT url FROM product_images WHERE product_id=$1 ORDER BY position",
      [product.id],
    )
  ).rows;
  expect(images).toHaveLength(5);
  for (const image of images) {
    const response = await page.request.get(image.url);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/webp");
  }
  console.log(
    `Image upload: ${buffer.length * 5} original bytes -> ${sentImageBytes} prepared image bytes (before multipart overhead).`,
  );
});
