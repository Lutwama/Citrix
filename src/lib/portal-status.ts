// Customer-facing wording for enquiry and quotation statuses (Phase 4C, D8 and
// D9). Staff wording stays in src/lib/enquiry.ts; customers never see it.
// "quotation_prepared" means a draft exists, so customers see "Being reviewed".

export type StatusTone = "blue" | "purple" | "orange" | "teal" | "green" | "gray" | "red";

type RequestStatus = { label: string; tone: StatusTone; help: string };

const REQUEST_STATUS: Record<string, RequestStatus> = {
  new: { label: "Received", tone: "blue", help: "We have received your request and will review it shortly." },
  under_review: {
    label: "Being reviewed",
    tone: "purple",
    help: "Our team is reviewing your request and preparing the next step.",
  },
  quotation_prepared: {
    label: "Being reviewed",
    tone: "purple",
    help: "Our team is reviewing your request and preparing the next step.",
  },
  awaiting_info: {
    label: "We need more information",
    tone: "orange",
    help: "We need a few more details from you. Please contact us on WhatsApp.",
  },
  quotation_sent: {
    label: "Quotation ready",
    tone: "teal",
    help: "Your quotation is ready. You can view it below and reply to us on WhatsApp.",
  },
  approved: { label: "Approved", tone: "green", help: "Your request has been approved." },
  in_progress: { label: "In progress", tone: "blue", help: "We are working on your request." },
  completed: { label: "Completed", tone: "green", help: "This request has been completed." },
  declined: { label: "Closed", tone: "gray", help: "This request has been closed." },
  cancelled: { label: "Cancelled", tone: "gray", help: "This request has been cancelled." },
};

export function requestStatus(status: string): RequestStatus {
  return REQUEST_STATUS[status] ?? { label: "Received", tone: "gray", help: "" };
}

/** Requests that are still open: awaiting action from us or the customer, or in progress. */
export const OPEN_REQUEST_STATUSES = [
  "new",
  "under_review",
  "awaiting_info",
  "quotation_prepared",
  "quotation_sent",
  "approved",
  "in_progress",
] as const;

/** Quotation statuses a customer may see. Drafts never leave the office. */
export const CUSTOMER_QUOTE_STATUSES = ["issued", "accepted", "rejected"] as const;

export type QuoteView = "awaiting" | "expired" | "accepted" | "declined";

/** How a quotation looks to the customer. Issued and past its valid-until date = expired (D9). */
export function quoteView(status: string, validUntil: string | null, today: string): QuoteView {
  if (status === "accepted") return "accepted";
  if (status === "rejected") return "declined";
  if (validUntil && validUntil < today) return "expired";
  return "awaiting";
}

export const QUOTE_VIEW: Record<QuoteView, { label: string; tone: StatusTone }> = {
  awaiting: { label: "Awaiting your reply", tone: "teal" },
  expired: { label: "Expired", tone: "orange" },
  accepted: { label: "Accepted", tone: "green" },
  declined: { label: "Declined", tone: "gray" },
};

/** Live references are CS-2026-00001 / QT-2026-0001; the test database adds TEST-. */
export const REQUEST_REF = /^(TEST-)?CS-\d{4}-\d{5,}$/;
export const QUOTE_REF = /^(TEST-)?QT-\d{4}-\d{4,}$/;
