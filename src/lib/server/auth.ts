import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db, isDatabaseConfigured } from "./db";

// Single-administrator sign-in.
//
// The password is checked by Supabase Auth (the account is created in the
// Supabase dashboard, public sign-ups are disabled). Only the address in
// ADMIN_EMAIL is accepted. After that, the site issues its own signed,
// HTTP-only session cookie that lasts 12 hours, and every admin page, action
// and download checks it on the server.

const COOKIE = "cs_admin";
const TTL_SECONDS = 12 * 60 * 60;

const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "") ?? "";
const anonKey = process.env.SUPABASE_ANON_KEY ?? "";
const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();

export const isAuthConfigured = Boolean(isDatabaseConfigured && anonKey && adminEmail);

// Signing key derived from the service-role key, so there's no extra secret to manage.
function signingKey() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createHmac("sha256", secret).update("citrix-admin-session-v1").digest();
}

const b64 = (s: string | Buffer) => Buffer.from(s).toString("base64url");
const sign = (payload: string) => createHmac("sha256", signingKey()).update(payload).digest("base64url");

export type AdminSession = { sub: string; email: string; exp: number };

function verify(token: string | undefined): AdminSession | null {
  if (!token || !isAuthConfigured) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, "base64url").toString()) as AdminSession;
    if (s.exp * 1000 < Date.now() || s.email !== adminEmail) return null;
    return s;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  return verify((await cookies()).get(COOKIE)?.value);
}

/** Call at the top of every admin page, server action and admin route. */
export async function requireAdmin(): Promise<AdminSession> {
  const s = await getAdminSession();
  if (!s) redirect("/admin/login");
  return s;
}

/** Hashed visitor IP for rate limiting (the raw IP is never stored). */
export async function clientKey() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256").update(signingKey()).update(ip).digest("hex");
}

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function login(email: string, password: string): Promise<LoginResult> {
  if (!isAuthConfigured) return { ok: false, error: "Sign-in isn't set up yet. See docs/phase3-setup.md." };

  const limited = await db.rpc<boolean>("check_rate_limit", {
    p_bucket: "admin_login",
    p_key_hash: await clientKey(),
    p_max: 5,
    p_window_seconds: 15 * 60,
  });
  if (limited) return { ok: false, error: "Too many attempts. Please wait 15 minutes and try again." };

  const normalised = email.trim().toLowerCase();
  const res = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: anonKey,
      ...(anonKey.startsWith("sb_") ? {} : { Authorization: `Bearer ${anonKey}` }),
    },
    body: JSON.stringify({ email: normalised, password }),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => null)) as {
    access_token?: string;
    user?: { id: string; email: string };
  } | null;
  // Same message for every failure, so the form doesn't reveal which part was wrong.
  if (!res.ok || !body?.user || body.user.email.toLowerCase() !== adminEmail) {
    return { ok: false, error: "Email or password is incorrect." };
  }

  // We only needed Supabase to check the password; end its session.
  if (body.access_token) {
    void fetch(`${supabaseUrl}/auth/v1/logout`, {
      method: "POST",
      headers: { apikey: anonKey, Authorization: `Bearer ${body.access_token}` },
    }).catch(() => undefined);
  }

  const session: AdminSession = {
    sub: body.user.id,
    email: adminEmail,
    exp: Math.floor(Date.now() / 1000) + TTL_SECONDS,
  };
  const payload = b64(JSON.stringify(session));
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: TTL_SECONDS,
  });
  return { ok: true };
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}
