import { z } from "zod";
import { getAdminSession } from "@/lib/server/auth";
import { db, storage } from "@/lib/server/db";

export const runtime = "nodejs";

// Admin-only: checks the session, then redirects to a download link that
// expires after 60 seconds. Attachments are never public.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return new Response("Not found", { status: 404 });
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  const file = await db.one<{ storage_path: string; original_name: string }>("enquiry_attachments", {
    select: "storage_path,original_name",
    id: `eq.${id}`,
  });
  if (!file) return new Response("Not found", { status: 404 });
  const url = await storage.signedUrl(file.storage_path, 60, file.original_name);
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store" } });
}
