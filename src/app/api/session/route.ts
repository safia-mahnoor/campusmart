import { NextResponse, type NextRequest, connection } from "next/server";
import { apiUser } from "@/lib/auth";
import { api } from "@/lib/http";
export async function GET(request: NextRequest) {
  // These JSON endpoints always run after a real request, outside error handling.
  await connection();
  return api(request, async () => {
    const user = await apiUser();
    return NextResponse.json(
      { user: { name: user.name, role: user.role } },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  });
}
