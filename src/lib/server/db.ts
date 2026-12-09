import "server-only";

// Minimal server-side client for Supabase's REST API (PostgREST + Storage),
// using the service-role key. Never import this from client components: the
// key bypasses row-level security. Everything the public site needs goes
// through API routes that validate input first.

const url = process.env.SUPABASE_URL?.replace(/\/+$/, "") ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export const isDatabaseConfigured = Boolean(url && serviceKey);

export const ATTACHMENTS_BUCKET = "enquiry-attachments";

export class DbError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: unknown,
  ) {
    super(message);
  }
}

function headers(extra: Record<string, string> = {}): Record<string, string> {
  if (!isDatabaseConfigured) throw new DbError("Database is not configured", 503);
  // New-style secret keys (sb_secret_…) go in `apikey` only; legacy JWT keys
  // are also sent as a bearer token.
  return {
    apikey: serviceKey,
    ...(serviceKey.startsWith("sb_") ? {} : { Authorization: `Bearer ${serviceKey}` }),
    ...extra,
  };
}

async function request<T>(
  path: string,
  init: RequestInit & { headers?: Record<string, string> } = {},
): Promise<{
  data: T;
  total: number | null;
}> {
  const res = await fetch(`${url}${path}`, { ...init, headers: headers(init.headers), cache: "no-store" });
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message = (body && (body.message || body.error)) || `Database request failed (${res.status})`;
    throw new DbError(message, res.status, body);
  }
  // Content-Range: 0-19/57 when Prefer: count=exact is sent.
  const range = res.headers.get("content-range");
  const total = range?.includes("/") ? Number(range.split("/")[1]) : null;
  return { data: body as T, total: Number.isFinite(total) ? total : null };
}

export type Query = Record<string, string | number | undefined | null>;

function qs(query: Query = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== "") p.append(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Makes search text safe for a PostgREST `ilike` / `or` filter (words joined by wildcards). */
export function filterText(s: string) {
  return s
    .replace(/[,()*\\:"'.%]/g, " ")
    .trim()
    .slice(0, 80)
    .split(/\s+/)
    .filter(Boolean)
    .join("*");
}

export const db = {
  /** GET rows. Pass `count: true` to also get the total for paging. */
  async select<T>(table: string, query: Query = {}, opts: { count?: boolean } = {}) {
    return request<T[]>(`/rest/v1/${table}${qs(query)}`, {
      headers: opts.count ? { Prefer: "count=exact" } : {},
    });
  },
  async one<T>(table: string, query: Query): Promise<T | null> {
    const { data } = await request<T[]>(`/rest/v1/${table}${qs({ ...query, limit: 1 })}`);
    return data[0] ?? null;
  },
  async insert<T>(table: string, rows: object | object[]): Promise<T[]> {
    const { data } = await request<T[]>(`/rest/v1/${table}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify(rows),
    });
    return data;
  },
  async update<T>(table: string, query: Query, values: object): Promise<T[]> {
    const { data } = await request<T[]>(`/rest/v1/${table}${qs(query)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify(values),
    });
    return data;
  },
  async remove(table: string, query: Query): Promise<void> {
    await request(`/rest/v1/${table}${qs(query)}`, { method: "DELETE" });
  },
  async rpc<T>(fn: string, args: object = {}): Promise<T> {
    const { data } = await request<T>(`/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    return data;
  },
};

// ---------------------------------------------------------------------------
// Private storage
// ---------------------------------------------------------------------------

const objectPath = (path: string) => path.split("/").map(encodeURIComponent).join("/");

export const storage = {
  async upload(path: string, body: Uint8Array, contentType: string) {
    await request(`/storage/v1/object/${ATTACHMENTS_BUCKET}/${objectPath(path)}`, {
      method: "POST",
      headers: { "Content-Type": contentType, "x-upsert": "false", "Cache-Control": "private, max-age=0" },
      body: body as unknown as BodyInit,
    });
  },
  async remove(paths: string[]) {
    if (!paths.length) return;
    await request(`/storage/v1/object/${ATTACHMENTS_BUCKET}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: paths }),
    });
  },
  /** A short-lived link to download a private file. */
  async signedUrl(path: string, expiresIn = 60, downloadName?: string) {
    const { data } = await request<{ signedURL: string }>(
      `/storage/v1/object/sign/${ATTACHMENTS_BUCKET}/${objectPath(path)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expiresIn }),
      },
    );
    const link = `${url}/storage/v1${data.signedURL}`;
    return downloadName ? `${link}&download=${encodeURIComponent(downloadName)}` : link;
  },
};
