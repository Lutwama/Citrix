import { z } from "zod";
import { getAdminSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { quotationPdf } from "@/lib/server/quotation-pdf";

export const runtime = "nodejs";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return new Response("Not found", { status: 404 });
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  const pdf = await quotationPdf(id);
  if (!pdf) return new Response("Not found", { status: 404 });
  const row = await db.one<{ number: string }>("quotations", { select: "number", id: `eq.${id}` });
  const inline = new URL(req.url).searchParams.get("view") === "1";
  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${row?.number ?? "quotation"}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
