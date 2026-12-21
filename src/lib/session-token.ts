import { SignJWT, jwtVerify } from "jose";
import type { Role } from "./types";
export const COOKIE_NAME = "campusmart_session";
function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32)
    throw new Error("Run npm run setup to create SESSION_SECRET.");
  return new TextEncoder().encode(secret);
}
export async function signSession(
  userId: string,
  role: Role,
  sessionId: string,
) {
  return new SignJWT({ role, sid: sessionId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuer("campusmart")
    .setAudience("campusmart-web")
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(key());
}
export async function verifySession(token: string) {
  try {
    const { payload } = await jwtVerify(token, key(), {
      algorithms: ["HS256"],
      issuer: "campusmart",
      audience: "campusmart-web",
    });
    return payload.sub && typeof payload.sid === "string" ? payload : null;
  } catch {
    return null;
  }
}
