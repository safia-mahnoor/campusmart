import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { AppError } from "./types";
export async function api(
  request: NextRequest,
  run: () => Promise<Response>,
): Promise<Response> {
  const start = performance.now();
  let status = 500;
  try {
    const result = await run();
    status = result.status;
    return result;
  } catch (error) {
    let code = "INTERNAL_ERROR",
      message = "The server could not complete this request.";
    let details: unknown;
    if (error instanceof ZodError) {
      status = 400;
      code = "INVALID_INPUT";
      message = error.issues[0]?.message ?? "Invalid input.";
      details = error.flatten();
    } else if (error instanceof AppError) {
      status = error.status;
      code = error.code;
      message = error.message;
    } else if (error instanceof SyntaxError) {
      status = 400;
      code = "INVALID_JSON";
      message = "Send a valid JSON body.";
    } else
      console.error(
        JSON.stringify({
          level: "error",
          event: "api_error",
          message: error instanceof Error ? error.message : "Unknown error",
        }),
      );
    return NextResponse.json(
      { error: { code, message, ...(details ? { details } : {}) } },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  } finally {
    console.info(
      JSON.stringify({
        level: "info",
        event: "request",
        method: request.method,
        path: request.nextUrl.pathname,
        status,
        durationMs: Number((performance.now() - start).toFixed(2)),
      }),
    );
  }
}
export function sameOrigin(request: NextRequest) {
  const site = new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  );
  const origins = [site.origin];
  if (
    site.protocol === "http:" &&
    ["localhost", "127.0.0.1"].includes(site.hostname)
  )
    origins.push(
      `${site.protocol}//${site.hostname === "localhost" ? "127.0.0.1" : "localhost"}:${site.port || 80}`,
    );
  if (!origins.includes(request.headers.get("origin") ?? ""))
    throw new AppError(
      403,
      "INVALID_ORIGIN",
      "This request must come from the CampusMart website.",
    );
}
export async function jsonBody(request: NextRequest) {
  const body = await request.text();
  if (body.length > 4096)
    throw new AppError(400, "BODY_TOO_LARGE", "The request body is too large.");
  return JSON.parse(body);
}
