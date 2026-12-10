import "server-only";
import { notFound } from "next/navigation";
import { kampalaToday, type Currency } from "@/lib/format";
import { effectiveTerms } from "@/lib/quote-terms";
import {
  CUSTOMER_QUOTE_STATUSES,
  OPEN_REQUEST_STATUSES,
  QUOTE_REF,
  REQUEST_REF,
  quoteView,
  type QuoteView,
} from "@/lib/portal-status";
import { db, DbError, type Query } from "./db";
import { requirePortal, type PortalSession } from "./portal-auth";

// Everything the customer portal shows comes through this module (Phase 4C).
//
// Rules, enforced here on the server and nowhere else:
//  1. The customer is taken from the signed-in session (requirePortal), never
//     from the browser. Every query filters on that customer_id.
//  2. A detail lookup asks for "this reference AND this customer" in one query;
//     anything else is the same 404 as a reference that doesn't exist.
//  3. Columns are listed explicitly. Staff-only data (private notes, follow-ups,
//     activity, priority, review fields, the submitted-contact copy on
//     enquiries) is never selected.
//  4. Quotations: issued, accepted or rejected only; drafts never.
//     Enquiries: hidden while flagged for review (needs_review), decision D1,
//     and so are quotations linked to such an enquiry.
//  5. Amounts stay in each quotation's own currency; nothing is converted or
//     added across currencies.

export const PORTAL_PAGE = 10;

const num = (v: unknown) => Number(v ?? 0);
const VISIBLE_QUOTES = `in.(${CUSTOMER_QUOTE_STATUSES.join(",")})`;
const OPEN_REQUESTS = `in.(${OPEN_REQUEST_STATUSES.join(",")})`;

const visibleRequests = (s: PortalSession): Query => ({ customer_id: `eq.${s.customerId}`, needs_review: "is.false" });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The customer's quotations that may be shown: never drafts, and not those
 * linked to a request that is still waiting for review (D1 applies to the
 * quotation as well as the request it belongs to).
 */
async function myQuotes(s: PortalSession): Promise<Query> {
  const base: Query = { customer_id: `eq.${s.customerId}`, status: VISIBLE_QUOTES };
  const { data: flagged } = await db.select<{ id: string }>("enquiries", {
    select: "id",
    customer_id: `eq.${s.customerId}`,
    needs_review: "is.true",
    limit: 200,
  });
  const ids = flagged.map((e) => e.id).filter((id) => UUID.test(id));
  return ids.length ? { ...base, or: `(enquiry_id.is.null,enquiry_id.not.in.(${ids.join(",")}))` } : base;
}

const REQUEST_LIST = "reference,service,status,created_at";
const QUOTE_LIST = "number,title,currency,status,total,issue_date,valid_until,enquiry:enquiries(reference,needs_review)";

export type MyRequestRow = { reference: string; service: string; status: string; created_at: string };

type RawQuote = {
  number: string;
  title: string | null;
  currency: Currency;
  status: string;
  total: number | string;
  issue_date: string | null;
  valid_until: string | null;
  enquiry: { reference: string; needs_review: boolean } | null;
};

export type MyQuoteRow = {
  number: string;
  title: string | null;
  currency: Currency;
  total: number;
  issueDate: string | null;
  validUntil: string | null;
  view: QuoteView;
  /** The linked request, only when the customer can open it. */
  requestRef: string | null;
};

function toQuoteRow(q: RawQuote, today: string): MyQuoteRow {
  return {
    number: q.number,
    title: q.title,
    currency: q.currency,
    total: num(q.total),
    issueDate: q.issue_date,
    validUntil: q.valid_until,
    view: quoteView(q.status, q.valid_until, today),
    requestRef: q.enquiry && !q.enquiry.needs_review ? q.enquiry.reference : null,
  };
}

/**
 * A page of rows with the total. A page past the end (for example ?page=9 with
 * only two rows) is answered by the database with 416; treat it as empty so
 * the page shows "No more ..." instead of an error.
 */
async function selectPage<T>(table: string, query: Query) {
  try {
    return await db.select<T>(table, query, { count: true });
  } catch (e) {
    if (e instanceof DbError && e.status === 416) return { data: [] as T[], total: 0 };
    throw e;
  }
}

const pageNumber = (raw: string | undefined) => {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 1000 ? n : 1;
};

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

export async function getMyOverview() {
  const s = await requirePortal();
  const today = kampalaToday();
  const [all, open, recent, quotes] = await Promise.all([
    db.select("enquiries", { select: "reference", ...visibleRequests(s), limit: 1 }, { count: true }),
    db.select("enquiries", { select: "reference", ...visibleRequests(s), status: OPEN_REQUESTS, limit: 1 }, { count: true }),
    db.select<MyRequestRow>("enquiries", {
      select: REQUEST_LIST,
      ...visibleRequests(s),
      order: "created_at.desc",
      limit: 3,
    }),
    db.select<RawQuote>("quotations", {
      select: QUOTE_LIST,
      ...(await myQuotes(s)),
      order: "issued_at.desc.nullslast,created_at.desc",
      limit: 500,
    }),
  ]);
  const rows = quotes.data.map((q) => toQuoteRow(q, today));
  // Totals of quotations awaiting a reply, one figure per currency.
  const awaitingByCurrency: Partial<Record<Currency, number>> = {};
  for (const q of rows.filter((r) => r.view === "awaiting")) {
    awaitingByCurrency[q.currency] = (awaitingByCurrency[q.currency] ?? 0) + q.total;
  }
  return {
    session: s,
    requestsTotal: all.total ?? 0,
    requestsOpen: open.total ?? 0,
    quotationsTotal: rows.length,
    quotationsAwaiting: rows.filter((r) => r.view === "awaiting").length,
    awaitingByCurrency,
    recentRequests: recent.data,
    recentQuotations: rows.slice(0, 3),
  };
}

// ---------------------------------------------------------------------------
// Requests (enquiries)
// ---------------------------------------------------------------------------

export async function listMyRequests(rawPage?: string) {
  const s = await requirePortal();
  const page = pageNumber(rawPage);
  const { data, total } = await selectPage<MyRequestRow>("enquiries", {
    select: REQUEST_LIST,
    ...visibleRequests(s),
    order: "created_at.desc",
    limit: PORTAL_PAGE,
    offset: (page - 1) * PORTAL_PAGE,
  });
  return { items: data, total: total ?? data.length, page };
}

type RawRequest = MyRequestRow & {
  id: string;
  description: string;
  budget: string | null;
  preferred_date: string | null;
  details: Record<string, unknown> | null;
};

export async function getMyRequest(reference: string) {
  const s = await requirePortal();
  if (!REQUEST_REF.test(reference)) notFound();
  const e = await db.one<RawRequest>("enquiries", {
    select: "id,reference,service,status,description,budget,preferred_date,details,created_at",
    reference: `eq.${reference}`,
    ...visibleRequests(s),
  });
  if (!e) notFound();
  const today = kampalaToday();
  const { data: quotes } = await db.select<RawQuote>("quotations", {
    select: QUOTE_LIST,
    enquiry_id: `eq.${e.id}`,
    ...(await myQuotes(s)),
    order: "issued_at.desc.nullslast,created_at.desc",
  });
  // The internal id stays on the server.
  const request = {
    reference: e.reference,
    service: e.service,
    status: e.status,
    created_at: e.created_at,
    description: e.description,
    budget: e.budget,
    preferred_date: e.preferred_date,
    details: e.details ?? {},
  };
  return { request, quotations: quotes.map((q) => toQuoteRow(q, today)) };
}

// ---------------------------------------------------------------------------
// Quotations
// ---------------------------------------------------------------------------

export async function listMyQuotations(rawPage?: string) {
  const s = await requirePortal();
  const page = pageNumber(rawPage);
  const today = kampalaToday();
  const { data, total } = await selectPage<RawQuote>("quotations", {
    select: QUOTE_LIST,
    ...(await myQuotes(s)),
    order: "issued_at.desc.nullslast,created_at.desc",
    limit: PORTAL_PAGE,
    offset: (page - 1) * PORTAL_PAGE,
  });
  return { items: data.map((q) => toQuoteRow(q, today)), total: total ?? data.length, page };
}

type RawQuoteDetail = RawQuote & {
  discount_type: "none" | "percent" | "amount";
  discount_value: number | string;
  subtotal: number | string;
  discount_amount: number | string;
  notes: string | null;
  terms: string | null;
  enquiry: { reference: string; service: string; needs_review: boolean } | null;
  items: { position: number; description: string; quantity: number | string; unit_price: number | string; line_total: number | string }[];
};

export async function getMyQuotation(number: string) {
  const s = await requirePortal();
  if (!QUOTE_REF.test(number)) notFound();
  const q = await db.one<RawQuoteDetail>("quotations", {
    select:
      "number,title,currency,status,total,issue_date,valid_until,discount_type,discount_value,subtotal,discount_amount,notes,terms," +
      "enquiry:enquiries(reference,service,needs_review),items:quotation_items(position,description,quantity,unit_price,line_total)",
    number: `eq.${number}`,
    ...(await myQuotes(s)),
  });
  if (!q) notFound();
  // Customers only see issued, accepted or declined quotations, which show the
  // terms stored on them and never the current default (same rule as the PDF).
  const terms = effectiveTerms({ status: q.status, terms: q.terms }, null).text ?? "";
  const today = kampalaToday();
  return {
    ...toQuoteRow(q, today),
    service: q.enquiry && !q.enquiry.needs_review ? q.enquiry.service : null,
    discountType: q.discount_type,
    discountValue: num(q.discount_value),
    subtotal: num(q.subtotal),
    discountAmount: num(q.discount_amount),
    notes: q.notes,
    terms,
    items: [...(q.items ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((i) => ({
        description: i.description,
        quantity: num(i.quantity),
        unitPrice: num(i.unit_price),
        lineTotal: num(i.line_total),
      })),
  };
}

/**
 * For the PDF route: the quotation's internal id, only when it belongs to the
 * given signed-in customer and is visible to customers. Null otherwise.
 */
export async function myQuotationIdForPdf(s: PortalSession, number: string) {
  if (!QUOTE_REF.test(number)) return null;
  const filter = await myQuotes(s);
  return db
    .one<{ id: string; number: string }>("quotations", { select: "id,number", number: `eq.${number}`, ...filter })
    .catch(() => null);
}

// ---------------------------------------------------------------------------
// Account (read-only, decision D2)
// ---------------------------------------------------------------------------

export async function getMyAccount() {
  const s = await requirePortal();
  const [customer, account] = await Promise.all([
    db.one<{
      full_name: string;
      business_name: string | null;
      email: string;
      phone: string;
      country: string;
      preferred_channel: string;
      created_at: string;
    }>("customers", {
      select: "full_name,business_name,email,phone,country,preferred_channel,created_at",
      id: `eq.${s.customerId}`,
    }),
    db.one<{ activated_at: string | null; last_sign_in_at: string | null }>("portal_accounts", {
      select: "activated_at,last_sign_in_at",
      id: `eq.${s.accountId}`,
    }),
  ]);
  if (!customer) notFound();
  return { session: s, customer, account };
}
