import { NextResponse, type NextRequest, connection } from "next/server";
import { query, sql } from "@/db";
import { api } from "@/lib/http";
import { AppError } from "@/lib/types";
export async function GET(request: NextRequest) {
  // These JSON endpoints always run after a real request, outside error handling.
  await connection();
  return api(request, async () => {
    const start = performance.now();
    try {
      await query(sql`SELECT 1`);
    } catch {
      throw new AppError(
        503,
        "DATABASE_UNAVAILABLE",
        "The database is unavailable.",
      );
    }
    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        durationMs: Number((performance.now() - start).toFixed(2)),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  });
}
