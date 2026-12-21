import { NextResponse, type NextRequest } from "next/server";
import { connection } from "next/server";
import { api } from "@/lib/http";
import { uuid } from "@/lib/validation";
import { query, sql } from "@/db";
import { AppError } from "@/lib/types";
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  // These JSON endpoints always run after a real request, outside error handling.
  await connection();
  return api(request, async () => {
    const { id } = await context.params;
    uuid.parse(id);
    const [p] = await query<
      { stock: number; updated_at: Date } & Record<string, unknown>
    >(
      sql`SELECT p.stock,p.updated_at FROM products p JOIN vendors v ON v.id=p.vendor_id WHERE p.id=${id}::uuid AND p.status='published' AND p.deleted_at IS NULL AND v.status='approved'`,
    );
    if (!p) throw new AppError(404, "NOT_FOUND", "Product not found.");
    return NextResponse.json(
      { stock: p.stock, updatedAt: p.updated_at },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  });
}
