import { cookies } from "next/headers";
import crypto from "crypto";

export const ADMIN_COOKIE = "tabarak_admin_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 أيام

export interface AdminSession {
  email: string;
  userId: string;
  exp: number;
}

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}

function sign(payloadB64: string): string {
  return crypto.createHmac("sha256", getSecret()).update(payloadB64).digest("base64url");
}

export function createSessionToken(email: string, userId: string): string {
  const payload: AdminSession = {
    email,
    userId,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifySessionToken(token: string | undefined): AdminSession | null {
  if (!token || !getSecret()) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  const expected = sign(encoded);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as AdminSession;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    const allowedEmail = process.env.ADMIN_EMAIL;
    if (allowedEmail && payload.email.toLowerCase() !== allowedEmail.toLowerCase()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(ADMIN_COOKIE)?.value);
}

export const adminCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_MAX_AGE,
};

export const isAllowedAdminEmail = (email: string): boolean => {
  const allowed = process.env.ADMIN_EMAIL;
  return !allowed || email.toLowerCase() === allowed.toLowerCase();
};
