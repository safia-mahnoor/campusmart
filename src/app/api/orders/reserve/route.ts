import { NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { apiUser } from "@/lib/auth";
import { api, sameOrigin, jsonBody } from "@/lib/http";
import { reservationSchema } from "@/lib/validation";
import { reserveProduct } from "@/lib/reservations";
export async function POST(request: NextRequest) {
  return api(request, async () => {
    sameOrigin(request);
    const user = await apiUser("buyer");
    const data = reservationSchema.parse(await jsonBody(request));
    const result = await reserveProduct(user, data);
    revalidateTag("products", { expire: 0 });
    revalidateTag(`product:${data.productId}`, { expire: 0 });
    return NextResponse.json(
      { orderId: result.id, replayed: result.replayed },
      {
        status: result.replayed ? 200 : 201,
        headers: { "Cache-Control": "no-store" },
      },
    );
  });
}
