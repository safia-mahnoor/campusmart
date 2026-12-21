import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { writeFile, mkdir } from "node:fs/promises";
import {
  pool,
  base,
  cookieFor,
  fixtureProduct,
  cleanProduct,
  reserve,
} from "./test-helpers.mjs";
const checks = [];
const sessions = [];
let product;
async function check(name, run) {
  await run();
  checks.push({ name, passed: true });
  console.log("PASS:", name);
}
try {
  await check("health checks PostgreSQL", async () => {
    const r = await fetch(base + "/api/health");
    assert.equal(r.status, 200);
    assert.equal((await r.json()).database, "connected");
  });
  await check("search returns cursor-paginated data", async () => {
    const r = await fetch(base + "/api/products?q=calculus");
    assert.equal(r.status, 200);
    const data = await r.json();
    assert.equal(data.data.length, 8);
    assert.ok(data.nextCursor);
    const next = await fetch(
      base +
        "/api/products?q=calculus&cursor=" +
        encodeURIComponent(data.nextCursor),
    );
    const page = await next.json();
    assert.ok(!page.data.some((p) => data.data.some((old) => old.id === p.id)));
  });
  await check("invalid filter is a consistent 400 error", async () => {
    const r = await fetch(base + "/api/products?min=100&max=1");
    assert.equal(r.status, 400);
    assert.ok((await r.json()).error.code);
  });
  await check("malformed cursor is rejected", async () => {
    const r = await fetch(base + "/api/products?cursor=not-a-valid-cursor");
    assert.equal(r.status, 400);
  });
  const buyer = await cookieFor("buyer@campusmart.test");
  const other = await cookieFor("buyer53@campusmart.test");
  const vendor = await cookieFor("vendor@campusmart.test");
  sessions.push(buyer.sid, other.sid, vendor.sid);
  product = await fixtureProduct(3);
  await check("stock endpoint is fresh and never cached", async () => {
    const r = await fetch(base + `/api/products/${product}/stock`);
    assert.equal(r.status, 200);
    assert.ok(r.headers.get("cache-control").includes("no-store"));
    assert.equal((await r.json()).stock, 3);
  });
  await check("missing session is 401", async () => {
    const r = await reserve(product, "");
    assert.equal(r.status, 401);
  });
  await check("vendor cannot reserve as a buyer", async () => {
    const r = await reserve(product, vendor.cookie);
    assert.equal(r.status, 403);
  });
  await check("cross-site reservation is rejected", async () => {
    const r = await reserve(
      product,
      buyer.cookie,
      randomUUID(),
      1,
      "https://untrusted.example",
    );
    assert.equal(r.status, 403);
  });
  let order;
  await check("buyer reservation saves server-side price", async () => {
    const r = await reserve(product, buyer.cookie);
    assert.equal(r.status, 201);
    order = (await r.json()).orderId;
    const row = (
      await pool.query("SELECT total_cents FROM orders WHERE id=$1", [order])
    ).rows[0];
    assert.equal(row.total_cents, 12345);
  });
  await check(
    "another buyer receives a real HTTP 404 for that order",
    async () => {
      const r = await fetch(base + "/account/orders/" + order, {
        headers: { Cookie: other.cookie },
      });
      const html = await r.text();
      assert.equal(r.status, 404);
      assert.ok(!html.includes("Temporary automated test fixture."));
    },
  );
  await check("unauthenticated account redirects with next", async () => {
    const r = await fetch(base + "/account/orders?from=test", {
      redirect: "manual",
    });
    assert.ok([307, 308].includes(r.status));
    assert.ok(r.headers.get("location").includes("next="));
  });
  await check("legacy product URL is a permanent redirect", async () => {
    const r = await fetch(base + "/shop/" + product, { redirect: "manual" });
    assert.equal(r.status, 308);
    assert.ok(r.headers.get("location").endsWith("/products/" + product));
  });
  await check("revalidation rejects invalid secret", async () => {
    const r = await fetch(base + "/api/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tag: "products" }),
    });
    assert.equal(r.status, 401);
  });
  await check("approved secret revalidates a public tag", async () => {
    const r = await fetch(base + "/api/revalidate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-revalidate-secret": process.env.REVALIDATE_SECRET,
      },
      body: JSON.stringify({ tag: "products" }),
    });
    assert.equal(r.status, 200);
  });
  await check("help article is generated and accessible", async () => {
    const r = await fetch(base + "/help/orders/refunds");
    assert.equal(r.status, 200);
    assert.ok((await r.text()).includes("Orders, cancellations and refunds"));
  });
  await mkdir("docs/evidence", { recursive: true });
  await writeFile(
    "docs/evidence/integration.json",
    JSON.stringify(
      { passed: checks.length, checks, measuredAt: new Date().toISOString() },
      null,
      2,
    ),
  );
  console.log("ALL INTEGRATION CHECKS PASSED");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (product) await cleanProduct(product);
  if (sessions.length)
    await pool.query("DELETE FROM sessions WHERE id=ANY($1::uuid[])", [
      sessions,
    ]);
  await pool.end();
}
