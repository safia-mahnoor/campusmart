import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { randomUUID } from "node:crypto";
import { query, sql } from "@/db";
import { COOKIE_NAME, verifySession, signSession } from "./session-token";
import { safeNext } from "./validation";
import { AppError, type Role, type Session } from "./types";
// React cache deduplicates within ONE request; this is not shared Next.js data caching.
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const claim = await verifySession(token);
  if (!claim) return null;
  const rows = await query<Session & Record<string, unknown>>(
    sql`SELECT u.id,u.email,u.name,u.role,s.id AS "sessionId" FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=${claim.sid}::uuid AND u.id=${claim.sub}::uuid AND s.expires_at>now()`,
  );
  return rows[0] ?? null;
});
export async function requireSession(next = "/account") {
  const user = await getSession();
  if (!user) redirect(`/login?next=${encodeURIComponent(safeNext(next))}`);
  return user;
}
export async function requireRole(role: Role, next = "/account") {
  const user = await requireSession(next);
  if (user.role !== role) notFound();
  return user;
}
export async function apiUser(role?: Role) {
  const user = await getSession();
  if (!user)
    throw new AppError(401, "UNAUTHENTICATED", "Please log in to continue.");
  if (role && user.role !== role)
    throw new AppError(
      403,
      "FORBIDDEN",
      "Your account cannot perform this action.",
    );
  return user;
}
export async function createSession(userId: string, role: Role) {
  const id = randomUUID();
  await query(
    sql`INSERT INTO sessions(id,user_id,expires_at) VALUES(${id}::uuid,${userId}::uuid,now()+interval '24 hours')`,
  );
  const jar = await cookies();
  jar.set(COOKIE_NAME, await signSession(userId, role, id), {
    httpOnly: true,
    secure: (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https:"),
    sameSite: "lax",
    path: "/",
    maxAge: 86400,
  });
}
export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (token) {
    const claim = await verifySession(token);
    if (claim?.sid)
      await query(sql`DELETE FROM sessions WHERE id=${claim.sid}::uuid`);
  }
  jar.delete(COOKIE_NAME);
}
