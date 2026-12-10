import { getPortalSession } from "@/lib/server/portal-auth";
import { myQuotationIdForPdf } from "@/lib/server/portal-data";
import { quotationPdf } from "@/lib/server/quotation-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Customer quotation PDF (Phase 4C, D4). This route checks everything itself
// and does not rely on the page that shows the download button:
//  - a valid portal session for an active account (getPortalSession re-reads
//    the account on every call, so a disabled or signed-out account fails);
//  - the quotation number, looked up together with the signed-in customer;
//  - issued, accepted or declined only, never a draft.
// A quotation that is someone else's, a draft, or doesn't exist gets the same 404.

const PRIVATE = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };

export async function GET(req: Request, { params }: { params: Promise<{ number: string }> }) {
  const session = await getPortalSession();
  if (!session) {
    return new Response(null, { status: 302, headers: { ...PRIVATE, Location: "/portal/login" } });
  }
  const { number } = await params;
  const q = await myQuotationIdForPdf(session, number);
  if (!q) return new Response("Not found", { status: 404, headers: PRIVATE });

  const pdf = await quotationPdf(q.id);
  if (!pdf) return new Response("Not found", { status: 404, headers: PRIVATE });

  const inline = new URL(req.url).searchParams.get("view") === "1";
  return new Response(pdf as unknown as BodyInit, {
    headers: {
      ...PRIVATE,
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${q.number}.pdf"`,
    },
  });
}
