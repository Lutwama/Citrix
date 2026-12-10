import "server-only";
import { getSettings } from "@/lib/data";
import { SERVICE_NAMES, type ServiceSlug } from "@/lib/enquiry";
import { amountOnly, fmtDate, kampalaToday } from "@/lib/format";
import { effectiveTerms } from "@/lib/quote-terms";
import { siteUrl } from "@/lib/seo";
import { getQuotation, getSettingsRow } from "./admin-data";
import { renderQuotationPdf } from "./pdf";

/** Builds the branded PDF for a quotation, or null if it doesn't exist. */
export async function quotationPdf(id: string): Promise<Uint8Array | null> {
  const [found, settings, appSettings] = await Promise.all([getQuotation(id), getSettings(), getSettingsRow()]);
  if (!found) return null;
  const q = found.quotation;
  const c = q.customer;
  const discountLabel =
    q.discount_type === "percent"
      ? `Discount (${Number(q.discount_value)}%)`
      : q.discount_type === "amount"
        ? "Discount"
        : null;
  return renderQuotationPdf({
    number: q.number,
    status: q.status,
    currency: q.currency,
    title: q.title,
    issueDate: fmtDate(q.issue_date ?? kampalaToday()),
    validUntil: fmtDate(q.valid_until),
    enquiryReference: q.enquiry?.reference ?? null,
    serviceName: q.enquiry ? (SERVICE_NAMES[q.enquiry.service as ServiceSlug] ?? null) : null,
    customer: {
      name: c?.full_name ?? "",
      business: c?.business_name ?? null,
      email: c?.email ?? "",
      phone: c?.phone ?? "",
      country: c?.country ?? "",
    },
    items: (q.items ?? []).map((i) => ({
      description: i.description,
      quantity: i.quantity,
      unit_price: i.unit_price,
      line_total: i.line_total ?? 0,
    })),
    subtotal: q.subtotal,
    discountLabel:
      discountLabel && q.discount_type === "amount"
        ? `Discount (${q.currency} ${amountOnly(q.discount_value, q.currency)})`
        : discountLabel,
    discountAmount: q.discount_amount,
    total: q.total,
    notes: q.notes,
    // Drafts preview the default; issued quotations print only their saved terms.
    terms: effectiveTerms(q, appSettings.quote_terms).text,
    company: {
      name: "Citrix Solutions Ltd",
      address: settings.address,
      city: settings.city,
      poBox: settings.poBox,
      phone: settings.phone,
      phoneAlt: settings.phoneAlt,
      email: settings.email,
      website: siteUrl.replace(/^https?:\/\//, ""),
    },
  });
}
