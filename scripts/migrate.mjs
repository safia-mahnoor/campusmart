import "./env.mjs";
import pg from "pg";
import { readFile, readdir } from "node:fs/promises";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const db = await pool.connect();
try {
  await db.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations(name TEXT PRIMARY KEY,applied_at TIMESTAMPTZ NOT NULL DEFAULT now())",
  );
  for (const file of (await readdir("migrations"))
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(3376001)");
    if (
      !(await db.query("SELECT 1 FROM schema_migrations WHERE name=$1", [file]))
        .rowCount
    ) {
      await db.query(await readFile(`migrations/${file}`, "utf8"));
      await db.query("INSERT INTO schema_migrations(name) VALUES($1)", [file]);
      console.log("Applied", file);
    }
    await db.query("COMMIT");
  }
} catch (error) {
  await db.query("ROLLBACK");
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
} finally {
  db.release();
  await pool.end();
}
