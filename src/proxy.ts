import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, verifySession } from "@/lib/session-token";
import { query, sql } from "@/db";
import { uuid } from "@/lib/validation";
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const claim = token ? await verifySession(token) : null;
  if (!claim) {
    const url = new URL("/login", request.url);
    url.searchParams.set(
      "next",
      request.nextUrl.pathname + request.nextUrl.search,
    );
    return NextResponse.redirect(url);
  }
  // Return a real HTTP 404 before streaming can send a 200 shell.
  // The page repeats its own fresh session and ownership checks as the second layer.
  const order = request.nextUrl.pathname.match(
    /^\/account\/orders\/([^/]+)$/,
  )?.[1];
  if (order) {
    const permitted =
      uuid.safeParse(order).success &&
      (
        await query(
          sql`SELECT 1 FROM orders o JOIN sessions s ON s.user_id=o.buyer_id JOIN users u ON u.id=s.user_id WHERE o.id=${order}::uuid AND s.id=${claim.sid}::uuid AND u.id=${claim.sub}::uuid AND s.expires_at>now() AND u.role='buyer'`,
        )
      ).length > 0;
    if (!permitted)
      return new NextResponse(
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Order not found | CampusMart</title></head><body style="margin:0;background:#fbfbf6;color:#213d32;font-family:system-ui,sans-serif"><main style="max-width:600px;margin:15vh auto;padding:32px"><p>CampusMart</p><h1>That order is not in your account.</h1><p>Your reservations are private. Use your browser’s Back button to return to your orders.</p></main></body></html>',
        {
          status: 404,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "private, no-store",
          },
        },
      );
  }
  // This optimistic check is followed by fresh DB role/ownership checks on the server.
  return NextResponse.next();
}
export const config = {
  matcher: ["/account/:path*", "/vendor/:path*", "/admin/:path*"],
};
