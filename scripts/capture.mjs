import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { base, pool, cookieFor } from "./test-helpers.mjs";
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const sessions = [];
const errors = [];
await mkdir("docs/evidence/screenshots", { recursive: true });
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  for (const [name, path] of [
    ["home", "/"],
    ["catalogue", "/products"],
    ["product", "/products/00000004-0000-4000-8000-000000000002"],
    ["help", "/help"],
  ]) {
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    await page.locator("main h1").first().waitFor();
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: `docs/evidence/screenshots/${name}.png`,
      fullPage: name === "home",
    });
    if (name === "home")
      await page.screenshot({
        path: "docs/evidence/screenshots/home-top.png",
        fullPage: false,
      });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  await page.screenshot({
    path: "docs/evidence/screenshots/mobile-home.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const [role, email, path] of [
    ["buyer", "buyer@campusmart.test", "/account"],
    ["vendor", "vendor@campusmart.test", "/vendor/dashboard"],
    ["admin", "admin@campusmart.test", "/admin"],
  ]) {
    const session = await cookieFor(email);
    sessions.push(session.sid);
    await context.clearCookies();
    await context.addCookies([
      {
        name: "campusmart_session",
        value: session.cookie.split("=")[1],
        url: base,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    await page.locator("main h1").first().waitFor();
    await page.waitForTimeout(600);
    await page.screenshot({
      path: `docs/evidence/screenshots/${role}.png`,
      fullPage: false,
    });
  }
  await writeFile(
    "docs/evidence/browser-errors.json",
    JSON.stringify({ errors, measuredAt: new Date().toISOString() }, null, 2),
  );
  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Saved 8 actual app screenshots; no page errors.");
} finally {
  await browser.close();
  if (sessions.length)
    await pool.query("DELETE FROM sessions WHERE id=ANY($1::uuid[])", [
      sessions,
    ]);
  await pool.end();
}
