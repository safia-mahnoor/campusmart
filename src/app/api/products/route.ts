import { NextResponse, type NextRequest, connection } from "next/server";
import { api } from "@/lib/http";
import { parseFilters, searchProducts } from "@/lib/catalogue";
export async function GET(request: NextRequest) {
  // These JSON endpoints always run after a real request, outside error handling.
  await connection();
  return api(request, async () => {
    const filters = parseFilters(
      Object.fromEntries(request.nextUrl.searchParams),
    );
    const result = await searchProducts(filters, 8);
    return NextResponse.json(
      { data: result.items, nextCursor: result.nextCursor },
      { headers: { "Cache-Control": "no-store" } },
    );
  });
}
