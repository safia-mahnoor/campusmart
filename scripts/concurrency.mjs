import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { writeFile, mkdir } from "node:fs/promises";
import {
  pool,
  cookieFor,
  fixtureProduct,
  cleanProduct,
  reserve,
} from "./test-helpers.mjs";
let product;
const sessions = [];
try {
  product = await fixtureProduct(1);
  const [a, b] = await Promise.all([
    cookieFor("buyer@campusmart.test"),
    cookieFor("buyer53@campusmart.test"),
  ]);
  sessions.push(a.sid, b.sid);
  const keys = [randomUUID(), randomUUID()];
  const responses = await Promise.all([
    reserve(product, a.cookie, keys[0]),
    reserve(product, b.cookie, keys[1]),
  ]);
  const results = await Promise.all(
    responses.map(async (r, i) => ({
      buyer: i + 1,
      status: r.status,
      body: await r.json(),
    })),
  );
  console.log(JSON.stringify(results, null, 2));
  assert.deepEqual(results.map((x) => x.status).sort(), [201, 409]);
  const stock = (
    await pool.query("SELECT stock FROM products WHERE id=$1", [product])
  ).rows[0].stock;
  assert.equal(stock, 0);
  const winner = results.findIndex((x) => x.status === 201);
  const replay = await reserve(product, [a, b][winner].cookie, keys[winner]);
  const replayBody = await replay.json();
  assert.equal(replay.status, 200);
  assert.equal(replayBody.orderId, results[winner].body.orderId);
  assert.equal(
    (
      await pool.query(
        "SELECT count(*)::int AS n FROM order_items WHERE product_id=$1",
        [product],
      )
    ).rows[0].n,
    1,
  );
  const evidence = {
    test: "last-unit concurrency and idempotent retry",
    statuses: results.map((x) => x.status),
    remainingStock: stock,
    ordersCreated: 1,
    retryStatus: replay.status,
    passed: true,
    measuredAt: new Date().toISOString(),
  };
  await mkdir("docs/evidence", { recursive: true });
  await writeFile(
    "docs/evidence/concurrency.json",
    JSON.stringify(evidence, null, 2),
  );
  console.log(
    "PASS: exactly one reservation; loser receives 409; retry returns the same order.",
  );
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
