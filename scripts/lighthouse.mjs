import "./env.mjs";
import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
import { mkdir, writeFile } from "node:fs/promises";
const label =
  process.argv.find((x) => x.startsWith("--label="))?.split("=")[1] ?? "after";
if (!/^[a-z0-9-]+$/.test(label))
  throw new Error("Use a simple evidence label.");
const base = process.env.BASE_URL ?? "http://localhost:3000";
const chrome = await launch({
  chromePath:
    process.env.CHROME_PATH || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  chromeFlags: [
    "--headless",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
  ],
});
const results = [];
try {
  await mkdir("docs/evidence", { recursive: true });
  for (const [name, path] of [
    ["home", "/"],
    ["product", "/products/00000004-0000-4000-8000-000000000002"],
    ["catalogue", "/products"],
  ]) {
    const result = await lighthouse(base + path, {
      port: chrome.port,
      output: ["html", "json"],
      onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
      formFactor: "mobile",
      logLevel: "error",
    });
    if (!result) throw new Error("Lighthouse returned no result.");
    await writeFile(
      `docs/evidence/lighthouse-${label}-${name}.html`,
      result.report[0],
    );
    await writeFile(
      `docs/evidence/lighthouse-${label}-${name}.json`,
      result.report[1],
    );
    const lhr = result.lhr;
    const row = {
      page: name,
      url: base + path,
      performance: Math.round(lhr.categories.performance.score * 100),
      seo: Math.round(lhr.categories.seo.score * 100),
      accessibility: Math.round(lhr.categories.accessibility.score * 100),
      lcpMs: lhr.audits["largest-contentful-paint"].numericValue,
      cls: lhr.audits["cumulative-layout-shift"].numericValue,
    };
    results.push(row);
    console.log(JSON.stringify(row));
  }
  await writeFile(
    `docs/evidence/lighthouse-${label}-summary.json`,
    JSON.stringify(
      {
        label,
        profile: "Lighthouse mobile simulated throttling",
        measuredAt: new Date().toISOString(),
        results,
      },
      null,
      2,
    ),
  );
} finally {
  await chrome.kill();
}
