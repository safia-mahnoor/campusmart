import { chromium } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { base, pool, fixtureProduct, cleanProduct } from "./test-helpers.mjs";

// An actual, silent browser walkthrough. Temporary captions are presentation overlays,
// not application features. Add your own narration before class submission.
await mkdir("docs/evidence/video", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: {
    dir: "docs/evidence/video",
    size: { width: 1280, height: 720 },
  },
});
const page = await context.newPage();
const video = page.video();
const started = Date.now();
const email = `demo-${randomUUID()}@campusmart.test`;
let product;
async function hold(ms) {
  while (ms > 0) {
    const part = Math.min(ms, 20000);
    await page.waitForTimeout(part);
    ms -= part;
  }
}
async function caption(text, ms) {
  await page.evaluate((text) => {
    document.getElementById("demo-caption")?.remove();
    const div = document.createElement("div");
    div.id = "demo-caption";
    div.textContent = text;
    div.style.cssText =
      "position:fixed;z-index:2147483647;bottom:12px;left:20px;right:20px;background:#173e2bf2;color:white;padding:13px 18px;border-radius:9px;font:14px/1.5 system-ui;box-shadow:0 4px 20px #0003";
    document.body.append(div);
  }, text);
  await hold(ms);
}
async function goto(path) {
  await page.goto(base + path, { waitUntil: "domcontentloaded" });
  await page.locator("main h1").first().waitFor();
}
async function login(email, password) {
  await goto("/login");
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill(email);
  await page.locator('input[name="password"]:visible').fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}
const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
async function evidence(title, text) {
  await page.setContent(
    `<html lang="en"><head><title>${escape(title)}</title></head><body style="font:16px/1.5 system-ui;background:#fbfbf6;color:#213d32;margin:0;padding:45px"><p>CampusMart · actual local verification evidence</p><h1>${escape(title)}</h1><pre style="background:#eaf0e3;padding:24px;white-space:pre-wrap;font:16px/1.7 monospace;border-radius:12px">${escape(text)}</pre></body></html>`,
  );
}
try {
  product = await fixtureProduct(3);
  const fixture = (
    await pool.query("SELECT title FROM products WHERE id=$1", [product])
  ).rows[0];
  await goto("/");
  await caption(
    "1 · CampusMart: a real Next.js + PostgreSQL marketplace. The seeded catalogue, stores and accounts are synthetic demonstration data.",
    20000,
  );
  await page.evaluate(() => window.scrollTo({ top: 850, behavior: "smooth" }));
  await caption(
    "Responsive public catalogue · Next/image · local Next/font · student-run stores",
    15000,
  );
  await goto("/products?q=" + encodeURIComponent(fixture.title));
  await page
    .getByRole("heading", { name: fixture.title, exact: true })
    .getByRole("link")
    .click();
  await page.locator(".detail-price:visible").waitFor();
  await caption(
    "2 · Product shell is cached; reviews stream separately and live stock polls an uncached endpoint. This is a temporary demo product.",
    25000,
  );
  await page.getByRole("button", { name: "Reserve item" }).click();
  await page.waitForURL(/\/login\?next=/);
  await caption(
    "3 · Reserving while signed out redirects to login with the original product in the next parameter.",
    15000,
  );
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByLabel("Your name").fill("Campus Demo Buyer");
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill(email);
  await page.locator('input[name="password"]:visible').fill("CampusDemo12345!");
  await caption(
    "Registration validates input, hashes the password and creates an HTTP-only session. No public registration can choose the admin role.",
    15000,
  );
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await page.waitForURL("**/products/" + product);
  await page.getByRole("button", { name: "Reserve item" }).click();
  await page.waitForURL(/\/account\/orders\//);
  await page
    .getByRole("heading", { name: "Your campus reservation" })
    .waitFor();
  await caption(
    "4 · The buyer returns to the product, reserves it, and sees only their own order. PostgreSQL checks the current price and stock inside one transaction.",
    25000,
  );
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await login("vendor@campusmart.test", "Campus12345!");
  await page.waitForURL("**/vendor/dashboard");
  await caption(
    "5 · Vendor dashboard: own store, own products and own incoming orders. The sidebar persists across area navigation.",
    20000,
  );
  await goto(`/vendor/products/${product}/edit`);
  await page.locator('input[name="price"]:visible').fill("165.50");
  await page
    .locator('input[type="file"]:visible')
    .setInputFiles("public/images/books.png");
  await page.getByRole("checkbox").check();
  await caption(
    "The vendor uploads a real image, changes the price, and selects Publish now. Upload content and ownership are checked on the server.",
    15000,
  );
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await page.waitForURL("**/vendor/products");
  await goto("/products/" + product);
  await page.locator(".detail-price:visible").waitFor();
  await caption(
    "Publish now expires the product/catalogue tags immediately. The same public product now shows PKR 165.50 and the uploaded image.",
    25000,
  );
  await goto("/vendor/dashboard");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await login("admin@campusmart.test", "Campus12345!");
  await page.waitForURL("**/admin");
  await caption(
    "6 · Admin-only platform statistics. Role checks run in server pages and mutations, not just in proxy.",
    25000,
  );
  await goto("/admin/vendors");
  await caption(
    "Admin approval and suspension controls. Unapproved or suspended vendors are excluded from public catalogue queries.",
    25000,
  );
  const concurrency = spawnSync(process.execPath, ["scripts/concurrency.mjs"], {
    env: { ...process.env, BASE_URL: base },
    encoding: "utf8",
  });
  if (concurrency.status !== 0)
    throw new Error(concurrency.stderr + concurrency.stdout);
  const result = JSON.parse(
    await readFile("docs/evidence/concurrency.json", "utf8"),
  );
  await evidence(
    "Live concurrent reservation test",
    JSON.stringify(result, null, 2),
  );
  await caption(
    "7 · This script was executed during this recording: two buyers compete for one unit. One receives 201, the other 409; retrying returns the same order.",
    35000,
  );
  const benchmark = JSON.parse(
    await readFile("docs/evidence/query-performance.json", "utf8"),
  );
  await evidence(
    "Measured database optimisation",
    benchmark.queries
      .map(
        (q) =>
          `${q.name}: ${q.before.medianExecutionMs} ms -> ${q.after.medianExecutionMs} ms`,
      )
      .join("\n") +
      `\n\nN+1: ${benchmark.nPlusOne.before.queries} queries -> ${benchmark.nPlusOne.after.queries} query\nKeyset: ${benchmark.pagination.keyset.medianExecutionMs} ms; OFFSET: ${benchmark.pagination.offset.medianExecutionMs} ms\n\nFull EXPLAIN ANALYZE plans and measurement methods are included.`,
  );
  await caption(
    "8 · Actual measured plans and query counts on the seeded PostgreSQL database. Local timings are not production guarantees.",
    35000,
  );
  const health = await fetch(base + "/api/health").then((r) => r.json());
  await evidence(
    "Ready for the team’s local run",
    JSON.stringify(health, null, 2) +
      "\n\nSource, setup scripts, tests, report and evidence are included.\nPublic deployment and the team’s live viva still require the team.\nThis is a silent automated walkthrough; add your own narration.",
  );
  await caption(
    "End · See README and docs/FILE_GUIDE.md for Windows setup and each file’s function. Real team contributions and substantial AI assistance must be declared.",
    Math.max(10000, 330000 - (Date.now() - started)),
  );
} finally {
  await context.close();
  if (video) {
    const path = await video.path();
    await rename(path, "docs/evidence/video/CampusMart_Demo.webm");
  }
  await browser.close();
  if (product) await cleanProduct(product);
  await pool.query(
    "DELETE FROM sessions WHERE user_id IN(SELECT id FROM users WHERE email=$1)",
    [email],
  );
  await pool.query("DELETE FROM users WHERE email=$1", [email]);
  await pool.end();
  await writeFile(
    "docs/evidence/video/README.txt",
    "CampusMart_Demo.webm is a silent automated recording of the actual local application and test scripts. Temporary captions explain each stage. Add your own narration and review it before class submission.\n",
  );
}
console.log("Saved actual CampusMart demonstration video.");
