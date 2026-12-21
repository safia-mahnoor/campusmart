import "./env.mjs";
import { existsSync } from "node:fs";
import pg from "pg";
console.log("Node:", process.version, "| Project folder:", process.cwd());
console.log(".env.local present:", existsSync(".env.local"));
console.log(
  "Session secret configured:",
  (process.env.SESSION_SECRET?.length ?? 0) >= 32 &&
    !process.env.SESSION_SECRET?.includes("GENERATED"),
);
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 3000,
});
try {
  await pool.query("SELECT 1");
  console.log("Database connected.");
  console.log(
    (
      await pool.query(
        "SELECT (SELECT count(*) FROM users) users,(SELECT count(*) FROM vendors) vendors,(SELECT count(*) FROM products) products,(SELECT count(*) FROM orders) orders",
      )
    ).rows[0],
  );
} catch (error) {
  console.error("Database unavailable:", error.message);
  console.error("Start Docker Desktop, then run npm run setup.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
