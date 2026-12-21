import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest, connection } from "next/server";
import { uploadDir } from "@/lib/storage";
import { api } from "@/lib/http";
import { AppError } from "@/lib/types";
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ filename: string }> },
) {
  return api(request, async () => {
    await connection();
    const { filename } = await context.params;
    if (
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/.test(
        filename,
      )
    )
      throw new AppError(404, "NOT_FOUND", "Image not found.");
    try {
      const data = await readFile(path.join(uploadDir(), filename));
      return new NextResponse(new Uint8Array(data), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch {
      throw new AppError(404, "NOT_FOUND", "Image not found.");
    }
  });
}
