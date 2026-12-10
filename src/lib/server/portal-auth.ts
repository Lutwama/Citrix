import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { siteUrl } from "@/lib/seo";
import { clientKey } from "./auth";
import { db, isDatabaseConfigured } from "./db";
import { isSupabaseAuthConfigured } from "./supabase-auth";

// Customer portal sessions.
//
// Customers prove who they are with Supabase Auth (email + password), but the
// website then issues its own signed, HTTP-only cookie, separate from the admin
// cookie: different name, different signing key, and limited to /portal so the
// browser never even sends it to /admin. Every portal request re-checks the
// account in the database, so disabling an account, resetting its password or
// signing out ends every session at once (session_version).

const COOKIE = "cs_portal";
const COOKIE_PATH = "/portal";
const TTL_SECONDS = 12 * 60 * 60;

export const isPortalConfigured = Boolean(isDatabaseConfigured && isSupabaseAuthConfigured);

function signingKey() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createHmac("sha256", secret).update("citrix-portal-session-v1").digest();
}

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (payload: string) => createHmac("sha256", signingKey()).update(payload).digest("base64url");

type Token = { a: string; u: string; v: number; exp: number };

export type PortalAccountRow = {
  id: string;
  customer_id: string;
  auth_user_id: string | null;
  email: string;
  status: "invited" | "active" | "disabled";
  session_version: number;
  customer?: { full_name: string; business_name: string | null } | null;
};

export type PortalSession = {
  accountId: string;
  customerId: string;
  authUserId: string;
  email: string;
  name: string;
  business: string | null;
};

function readToken(raw: string | undefined): Token | null {
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const t = JSON.parse(Buffer.from(payload, "base64url").toString()) as Token;
    if (!t.a || !t.u || !Number.isInteger(t.v) || t.exp * 1000 < Date.now()) return null;
    return t;
  } catch {
    return null;
  }
}

/** The signed-in customer, or null. Checks the account on every call. */
export async function getPortalSession(): Promise<PortalSession | null> {
  if (!isPortalConfigured) return null;
  const token = readToken((await cookies()).get(COOKIE)?.value);
  if (!token) return null;
  const account = await db
    .one<PortalAccountRow>("portal_accounts", {
      select: "id,customer_id,auth_user_id,email,status,session_version,customer:customers(full_name,business_name)",
      id: `eq.${token.a}`,
    })
    .catch(() => null);
  if (
    !account ||
    account.status !== "active" ||
    account.session_version !== token.v ||
    account.auth_user_id !== token.u
  ) {
    return null;
  }
  return {
    accountId: account.id,
    customerId: account.customer_id,
    authUserId: token.u,
    email: account.email,
    name: account.customer?.full_name ?? "",
    business: account.customer?.business_name ?? null,
  };
}

/** Call at the top of every portal page and action that needs a signed-in customer. */
export async function requirePortal(): Promise<PortalSession> {
  const s = await getPortalSession();
  if (!s) redirect("/portal/login");
  return s;
}

export async function startPortalSession(account: { id: string; auth_user_id: string; session_version: number }) {
  const token: Token = {
    a: account.id,
    u: account.auth_user_id,
    v: account.session_version,
    exp: Math.floor(Date.now() / 1000) + TTL_SECONDS,
  };
  const payload = b64(JSON.stringify(token));
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: COOKIE_PATH,
    maxAge: TTL_SECONDS,
  });
}

export async function clearPortalCookie() {
  (await cookies()).set(COOKIE, "", { path: COOKIE_PATH, maxAge: 0, httpOnly: true, sameSite: "lax" });
}

/** SHA-256 of a link secret, as stored in portal_links.token_digest. */
export const digest = (token: string) => createHash("sha256").update(token).digest("hex");

/** Link secrets from Supabase are hex; anything else is rejected before any lookup. */
export const isLinkToken = (t: string) => /^[0-9a-f]{32,128}$/.test(t);

/**
 * Base address for invitation links. Production uses the site address; a
 * Vercel preview uses its own branch address so test links never point at the
 * live site; local development uses localhost.
 */
export function portalBaseUrl() {
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL) {
    return `https://${process.env.VERCEL_BRANCH_URL}`;
  }
  if (process.env.VERCEL_ENV === "production") return siteUrl;
  return process.env.PORTAL_DEV_URL || "http://localhost:3000";
}

/** True when this request has gone over the limit for the bucket. */
export async function overLimit(bucket: string, max: number, windowSeconds: number, key?: string) {
  const keyHash = key ? createHash("sha256").update(signingKey()).update(key).digest("hex") : await clientKey();
  return db
    .rpc<boolean>("check_rate_limit", {
      p_bucket: bucket,
      p_key_hash: keyHash,
      p_max: max,
      p_window_seconds: windowSeconds,
    })
    .catch(() => true); // if the check itself fails, refuse rather than allow unlimited attempts
}
