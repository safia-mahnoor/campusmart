import "./env.mjs";
import pg from "pg";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const db = await pool.connect();
const median = (values) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const indexes = [
  "products_public_category_price_idx",
  "orders_buyer_recent_idx",
  "reviews_product_recent_idx",
  "products_public_newest_idx",
  "products_public_price_idx",
  "vendors_status_idx",
  "sessions_expiry_idx",
];
async function explain(text, values) {
  const plans = [];
  for (let n = 0; n < 5; n++)
    plans.push(
      (await db.query("EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) " + text, values))
        .rows[0]["QUERY PLAN"][0],
    );
  return {
    medianExecutionMs: median(plans.map((p) => p["Execution Time"])),
    plan: plans[2],
  };
}
try {
  const category = (
    await db.query("SELECT id FROM categories ORDER BY id LIMIT 1")
  ).rows[0].id;
  const buyer = (
    await db.query(
      "SELECT id FROM users WHERE role='buyer' ORDER BY id LIMIT 1",
    )
  ).rows[0].id;
  const cases = [
    {
      name: "Published products by category and price",
      sql: "SELECT id,title,price_cents FROM products WHERE category_id=$1 AND status='published' AND deleted_at IS NULL AND price_cents>=50000 ORDER BY price_cents,id LIMIT 20",
      values: [category],
    },
    {
      name: "Buyer order history",
      sql: "SELECT id,status,total_cents FROM orders WHERE buyer_id=$1 ORDER BY created_at DESC,id DESC LIMIT 20",
      values: [buyer],
    },
    {
      name: "Latest public products",
      sql: "SELECT id,title FROM products WHERE status='published' AND deleted_at IS NULL ORDER BY created_at DESC,id DESC LIMIT 20",
      values: [],
    },
  ];
  // All DDL is rolled back: permanent application indexes and data stay intact.
  await db.query("BEGIN");
  for (const name of indexes) await db.query(`DROP INDEX IF EXISTS ${name}`);
  const before = [];
  for (const c of cases) before.push(await explain(c.sql, c.values));
  await db.query(
    await readFile("migrations/002_performance_indexes.sql", "utf8"),
  );
  const after = [];
  for (const c of cases) after.push(await explain(c.sql, c.values));
  await db.query("ROLLBACK");
  let queryCount = 0;
  const counted = async (text, values) => {
    queryCount++;
    return db.query(text, values);
  };
  let start = performance.now();
  const products = (
    await counted("SELECT id,vendor_id FROM products ORDER BY id LIMIT 20")
  ).rows;
  for (const p of products) {
    await counted("SELECT name FROM vendors WHERE id=$1", [p.vendor_id]);
    await counted("SELECT avg(rating) FROM reviews WHERE product_id=$1", [
      p.id,
    ]);
  }
  const n1 = { queries: queryCount, durationMs: performance.now() - start };
  queryCount = 0;
  start = performance.now();
  await counted(
    "SELECT p.id,v.name,r.rating FROM products p JOIN vendors v ON v.id=p.vendor_id LEFT JOIN LATERAL(SELECT avg(rating)AS rating FROM reviews WHERE product_id=p.id)r ON true ORDER BY p.id LIMIT 20",
  );
  const joined = { queries: queryCount, durationMs: performance.now() - start };
  const cursor = (
    await db.query("SELECT id FROM products ORDER BY id OFFSET 1499 LIMIT 1")
  ).rows[0]?.id;
  const pagination = cursor
    ? {
        offset: await explain(
          "SELECT id FROM products ORDER BY id OFFSET 1500 LIMIT 12",
          [],
        ),
        keyset: await explain(
          "SELECT id FROM products WHERE id>$1 ORDER BY id LIMIT 12",
          [cursor],
        ),
      }
    : null;
  const counts = (
    await db.query(
      "SELECT(SELECT count(*) FROM users)users,(SELECT count(*) FROM vendors)vendors,(SELECT count(*) FROM products)products,(SELECT count(*) FROM orders)orders",
    )
  ).rows[0];
  const result = {
    measuredAt: new Date().toISOString(),
    databaseVersion: (await db.query("SHOW server_version")).rows[0]
      .server_version,
    counts,
    method:
      "5 warm runs per plan; median EXPLAIN execution time; same data; temporary index DDL rolled back",
    queries: cases.map((c, i) => ({
      ...c,
      before: before[i],
      after: after[i],
    })),
    nPlusOne: { before: n1, after: joined },
    pagination,
  };
  await mkdir("docs/evidence", { recursive: true });
  await writeFile(
    "docs/evidence/query-performance.json",
    JSON.stringify(result, null, 2),
  );
  let markdown =
    "# Measured PostgreSQL query evidence\n\n" +
    result.method +
    "\n\n| Query | Before (ms) | After (ms) |\n|---|---:|---:|\n";
  for (const c of result.queries)
    markdown += `| ${c.name} | ${c.before.medianExecutionMs} | ${c.after.medianExecutionMs} |\n`;
  markdown += `\nN+1: ${n1.queries} queries -> ${joined.queries} query for 20 products.\n\nTimings are local measurements on this fixture, not production guarantees. Small query times may vary or increase even when a sort is removed. Full before/after plans are in query-performance.json.\n`;
  if (pagination)
    markdown += `\nDeep pagination (offset 1500): OFFSET ${pagination.offset.medianExecutionMs} ms; keyset ${pagination.keyset.medianExecutionMs} ms. Cursor lookup is setup, excluded from the keyset page request.\n`;
  await writeFile("docs/evidence/query-performance.md", markdown);
  console.log(markdown);
} catch (error) {
  await db.query("ROLLBACK").catch(() => {});
  console.error(error);
  process.exitCode = 1;
} finally {
  db.release();
  await pool.end();
}
