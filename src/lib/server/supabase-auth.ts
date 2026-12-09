import "server-only";

// Minimal server-side client for Supabase Auth (GoTrue) REST endpoints, in the
// same no-SDK style as db.ts. Admin calls use the secret (service-role) key and
// must only ever run on the server. Nothing here is sent to the browser.

const url = process.env.SUPABASE_URL?.replace(/\/+$/, "") ?? "";
const publishableKey = process.env.SUPABASE_ANON_KEY ?? "";
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export const isSupabaseAuthConfigured = Boolean(url && publishableKey && secretKey);

// New-style keys (sb_publishable_… / sb_secret_…) go in `apikey` only; legacy
// JWT keys are also sent as a bearer token.
const keyHeaders = (key: string): Record<string, string> => ({
  apikey: key,
  ...(key.startsWith("sb_") ? {} : { Authorization: `Bearer ${key}` }),
});

export class AuthApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
  ) {
    super(message);
  }
}

async function call<T>(
  path: string,
  init: { method: string; key: "public" | "secret"; token?: string; body?: object },
): Promise<T> {
  if (!isSupabaseAuthConfigured) throw new AuthApiError("Supabase Auth is not configured", 503, "not_configured");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...keyHeaders(init.key === "secret" ? secretKey : publishableKey),
  };
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  const res = await fetch(`${url}/auth/v1${path}`, {
    method: init.method,
    headers,
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const text = await res.text();
  let body: Record<string, unknown> | null = null;
  try {
    body = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    body = null;
  }
  if (!res.ok) {
    const code = String(body?.error_code ?? body?.error ?? res.status);
    const message = String(
      body?.msg ?? body?.message ?? body?.error_description ?? `Auth request failed (${res.status})`,
    );
    throw new AuthApiError(message, res.status, code);
  }
  return body as T;
}

export type AuthUser = { id: string; email?: string };
export type AuthSession = { access_token: string; refresh_token?: string; user: AuthUser };

/**
 * Creates an invitation or password-recovery link WITHOUT sending any email.
 * Returns the Auth user and the link's hashed token; the caller builds its own
 * link to the website around that token. "invite" also creates the Auth user.
 */
export async function generateLink(type: "invite" | "recovery", email: string) {
  const data = await call<Record<string, unknown> & { properties?: Record<string, unknown>; user?: AuthUser }>(
    "/admin/generate_link",
    { method: "POST", key: "secret", body: { type, email } },
  );
  // GoTrue returns the user's fields with the link properties alongside them;
  // accept the nested shape too, in case the response format changes.
  const hashedToken = String(data.properties?.hashed_token ?? data.hashed_token ?? "");
  const userId = String(data.user?.id ?? data.id ?? "");
  if (!hashedToken || !userId) throw new AuthApiError("Supabase did not return a link", 502, "no_link");
  return { userId, hashedToken };
}

/** Exchanges a link's hashed token for a short-lived session (consumes the token). */
export async function verifyTokenHash(type: "invite" | "recovery", tokenHash: string) {
  const session = await call<AuthSession>("/verify", {
    method: "POST",
    key: "public",
    body: { type, token_hash: tokenHash },
  });
  if (!session?.access_token || !session.user?.id) throw new AuthApiError("No session returned", 502, "no_session");
  return session;
}

/** Sets the signed-in user's password. */
export async function updatePassword(accessToken: string, password: string) {
  await call("/user", { method: "PUT", key: "public", token: accessToken, body: { password } });
}

/** Checks an email and password. Returns the Auth session (which the caller should end). */
export async function signInWithPassword(email: string, password: string) {
  return call<AuthSession>("/token?grant_type=password", {
    method: "POST",
    key: "public",
    body: { email, password },
  });
}

/** Revokes the user's Supabase sessions (all devices). Errors are ignored. */
export async function revokeSessions(accessToken: string) {
  await call("/logout?scope=global", { method: "POST", key: "public", token: accessToken }).catch(() => undefined);
}

/** Bans (disabled) or unbans a user so Supabase itself refuses to sign them in. */
export async function setUserBanned(userId: string, banned: boolean) {
  await call(`/admin/users/${encodeURIComponent(userId)}`, {
    method: "PUT",
    key: "secret",
    body: { ban_duration: banned ? "876000h" : "none" },
  });
}
