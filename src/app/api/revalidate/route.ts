import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { api, jsonBody } from "@/lib/http";
import { AppError } from "@/lib/types";
const input = z
  .object({
    tag: z
      .string()
      .regex(
        /^(products|vendors|categories|product:[a-f0-9-]{36}|vendor:[a-z0-9-]{1,100})$/,
      )
      .optional(),
    path: z
      .string()
      .regex(/^\/(products|vendors|categories)(\/[a-zA-Z0-9/-]+)?$/)
      .max(180)
      .optional(),
  })
  .refine((x) => x.tag || x.path, "Supply an allowed tag or path.");
export async function POST(request: NextRequest) {
  return api(request, async () => {
    const expected = process.env.REVALIDATE_SECRET;
    if (!expected || expected.length < 32)
      throw new AppError(
        503,
        "NOT_CONFIGURED",
        "Revalidation is not configured.",
      );
    const given = Buffer.from(request.headers.get("x-revalidate-secret") ?? "");
    const secret = Buffer.from(expected);
    if (given.length !== secret.length || !timingSafeEqual(given, secret))
      throw new AppError(
        401,
        "INVALID_SECRET",
        "The revalidation secret is invalid.",
      );
    const value = input.parse(await jsonBody(request));
    if (value.tag) revalidateTag(value.tag, { expire: 0 });
    if (value.path) revalidatePath(value.path);
    return NextResponse.json(
      { revalidated: true, ...value },
      { headers: { "Cache-Control": "no-store" } },
    );
  });
}
