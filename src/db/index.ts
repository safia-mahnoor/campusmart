import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql, type SQL } from "drizzle-orm";
import * as schema from "./schema";
const globalDb = globalThis as unknown as { campusPool?: Pool };
export const pool =
  globalDb.campusPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.DB_POOL_MAX ?? 5),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    application_name: "campusmart",
  });
globalDb.campusPool = pool;
pool.on("error", (error) =>
  console.error(
    JSON.stringify({
      level: "error",
      event: "db_pool",
      message: error.message,
    }),
  ),
);
export const db = drizzle(pool, { schema });
export async function query<T extends Record<string, unknown>>(
  statement: SQL,
): Promise<T[]> {
  const start = performance.now();
  // The row shape is declared at each parameterised SELECT and checked by integration tests.
  try {
    return (await db.execute<T>(statement)).rows as T[];
  } finally {
    const durationMs = Number((performance.now() - start).toFixed(2));
    if (durationMs >= Number(process.env.SLOW_QUERY_MS ?? 100))
      console.info(
        JSON.stringify({ level: "warn", event: "slow_query", durationMs }),
      );
  }
}
export { sql };
