import "server-only";
import { db, filterText, type Query } from "./db";

// Read-only queries for the admin dashboard. Callers must have checked
// requireAdmin() first.

export const PAGE = 20;

/** Matches the "pending" count on the overview (admin_overview in the migration). */
export const PENDING = ["under_review", "awaiting_info", "quotation_prepared", "quotation_sent", "approved"];

export type Customer = {
  id: string;
  full_name: string;
  business_name: string | null;
  email: string;
  phone: string;
  country: string;
  preferred_channel: string;
  created_at: string;
};

export type Enquiry = {
  id: string;
  reference: string;
  customer_id: string;
  service: string;
  status: string;
  priority: string;
  description: string;
  budget: string | null;
  preferred_date: string | null;
  details: Record<string, unknown>;
  customer_name: string;
  customer_email: string;
  business_name: string | null;
  // What the enquiry form submitted (Phase 4B). Older enquiries have nulls.
  customer_phone: string | null;
  customer_country: string | null;
  customer_preferred_channel: string | null;
  needs_review: boolean;
  review_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PortalAccount = {
  id: string;
  customer_id: string;
  auth_user_id: string | null;
  email: string;
  status: "invited" | "active" | "disabled";
  invited_at: string;
  activated_at: string | null;
  disabled_at: string | null;
  last_sign_in_at: string | null;
};

export type PortalLink = {
  id: string;
  kind: "invite" | "reset";
  status: "pending" | "used" | "revoked";
  expires_at: string;
  created_at: string;
  used_at: string | null;
};

export type Attachment = {
  id: string;
  enquiry_id: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
};

export type Note = {
  id: string;
  enquiry_id: string | null;
  customer_id: string | null;
  body: string;
  created_at: string;
};

export type FollowUp = {
  id: string;
  enquiry_id: string | null;
  customer_id: string;
  due_at: string;
  note: string;
  done_at: string | null;
  created_at: string;
  customer?: { full_name: string } | null;
  enquiry?: { reference: string } | null;
};

export type Activity = {
  id: number;
  enquiry_id: string | null;
  customer_id: string | null;
  quotation_id: string | null;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
};

export type QuotationItem = {
  id?: string;
  position?: number;
  description: string;
  quantity: number;
  unit_price: number;
  line_total?: number;
};

export type Quotation = {
  id: string;
  number: string;
  enquiry_id: string | null;
  customer_id: string;
  currency: "UGX" | "USD";
  status: "draft" | "issued" | "accepted" | "rejected";
  title: string | null;
  issue_date: string | null;
  valid_until: string | null;
  discount_type: "none" | "percent" | "amount";
  discount_value: number;
  subtotal: number;
  discount_amount: number;
  total: number;
  notes: string | null;
  terms: string | null;
  /** When the terms were saved at issue (migration 0007); empty for drafts and older quotations. */
  terms_saved_at?: string | null;
  issued_at: string | null;
  responded_at: string | null;
  created_at: string;
  customer?: Customer | null;
  enquiry?: { reference: string; service: string } | null;
  items?: QuotationItem[];
};

export type Overview = {
  total_enquiries: number;
  new: number;
  pending: number;
  in_progress: number;
  completed: number;
  customers: number;
  quotations_issued: number;
  quotations_awaiting: number;
  follow_ups_due: number;
};

export type Report = {
  by_service: Record<string, number>;
  by_status: Record<string, number>;
  by_month: { month: string; count: number }[];
  completed: number;
  total: number;
  new_customers: number;
  returning_customers: number;
  quotations: {
    currency: "UGX" | "USD";
    issued: number;
    accepted: number;
    rejected: number;
    issued_value: number;
    accepted_value: number;
  }[];
};

export type Settings = { quote_terms: string; default_validity_days: number };

const num = (v: unknown) => Number(v ?? 0);

export async function getOverview() {
  return db.rpc<Overview>("admin_overview");
}

export async function getReport(from: string, to: string, service: string | null) {
  return db.rpc<Report>("admin_report", { p_from: from, p_to: to, p_service: service });
}

export async function listEnquiries(f: {
  q?: string;
  service?: string;
  status?: string;
  view?: string;
  priority?: string;
  from?: string;
  to?: string;
  page?: number;
}) {
  const query: Query = {
    select: "id,reference,service,status,priority,customer_name,business_name,customer_email,needs_review,created_at",
    order: "created_at.desc",
    limit: PAGE,
    offset: Math.max(0, (f.page ?? 1) - 1) * PAGE,
  };
  if (f.service) query.service = `eq.${f.service}`;
  if (f.status) query.status = `eq.${f.status}`;
  else if (f.view === "pending") query.status = `in.(${PENDING.join(",")})`;
  else if (f.view === "open") query.status = `not.in.(completed,declined,cancelled)`;
  if (f.view === "review") query.needs_review = "is.true";
  if (f.priority) query.priority = `eq.${f.priority}`;
  const created: string[] = [];
  if (f.from) created.push(`created_at.gte.${f.from}T00:00:00+03:00`);
  if (f.to) created.push(`created_at.lte.${f.to}T23:59:59+03:00`);
  const q = f.q ? filterText(f.q) : "";
  const or = q
    ? `(reference.ilike.*${q}*,customer_name.ilike.*${q}*,customer_email.ilike.*${q}*,business_name.ilike.*${q}*)`
    : "";
  if (created.length) query.and = `(${created.join(",")})`;
  if (or) query.or = or;
  const { data, total } = await db.select<Enquiry>("enquiries", query, { count: true });
  return { items: data, total: total ?? data.length };
}

export async function getEnquiry(id: string) {
  const enquiry = await db.one<Enquiry & { customer: Customer }>("enquiries", {
    select: "*,customer:customers(*)",
    id: `eq.${id}`,
  });
  if (!enquiry) return null;
  const [attachments, notes, followUps, activity, quotations] = await Promise.all([
    db.select<Attachment>("enquiry_attachments", { enquiry_id: `eq.${id}`, order: "created_at.asc" }),
    db.select<Note>("notes", { enquiry_id: `eq.${id}`, order: "created_at.desc" }),
    db.select<FollowUp>("follow_ups", { enquiry_id: `eq.${id}`, order: "due_at.asc" }),
    db.select<Activity>("activity_log", { enquiry_id: `eq.${id}`, order: "created_at.desc", limit: 100 }),
    db.select<Quotation>("quotations", {
      select: "id,number,currency,status,total,valid_until,created_at",
      enquiry_id: `eq.${id}`,
      order: "created_at.desc",
    }),
  ]);
  return {
    enquiry,
    attachments: attachments.data,
    notes: notes.data,
    followUps: followUps.data,
    activity: activity.data,
    quotations: quotations.data.map((q) => ({ ...q, total: num(q.total) })),
  };
}

export async function listCustomers(f: { q?: string; page?: number }) {
  const query: Query = {
    select: "*,enquiries(count)",
    order: "created_at.desc",
    limit: PAGE,
    offset: Math.max(0, (f.page ?? 1) - 1) * PAGE,
  };
  const q = f.q ? filterText(f.q) : "";
  if (q) query.or = `(full_name.ilike.*${q}*,email.ilike.*${q}*,business_name.ilike.*${q}*,phone.ilike.*${q}*)`;
  const { data, total } = await db.select<Customer & { enquiries: { count: number }[] }>("customers", query, {
    count: true,
  });
  return {
    items: data.map((c) => ({ ...c, enquiry_count: c.enquiries?.[0]?.count ?? 0 })),
    total: total ?? data.length,
  };
}

export async function getCustomer(id: string) {
  const customer = await db.one<Customer>("customers", { id: `eq.${id}` });
  if (!customer) return null;
  const [enquiries, quotations, notes, followUps, activity, portal] = await Promise.all([
    db.select<Enquiry>("enquiries", {
      select: "id,reference,service,status,priority,needs_review,created_at",
      customer_id: `eq.${id}`,
      order: "created_at.desc",
    }),
    db.select<Quotation>("quotations", {
      select: "id,number,currency,status,total,valid_until,created_at",
      customer_id: `eq.${id}`,
      order: "created_at.desc",
    }),
    db.select<Note>("notes", { customer_id: `eq.${id}`, order: "created_at.desc" }),
    db.select<FollowUp>("follow_ups", {
      select: "*,enquiry:enquiries(reference)",
      customer_id: `eq.${id}`,
      order: "due_at.desc",
    }),
    db.select<Activity>("activity_log", { customer_id: `eq.${id}`, order: "created_at.desc", limit: 100 }),
    getPortalAccess(id),
  ]);
  return {
    customer,
    portal,
    enquiries: enquiries.data,
    quotations: quotations.data.map((q) => ({ ...q, total: num(q.total) })),
    notes: notes.data,
    followUps: followUps.data,
    activity: activity.data,
  };
}

/** Portal account and its recent links for a customer (no link secrets are stored). */
export async function getPortalAccess(customerId: string) {
  const account = await db.one<PortalAccount>("portal_accounts", {
    select: "id,customer_id,auth_user_id,email,status,invited_at,activated_at,disabled_at,last_sign_in_at",
    customer_id: `eq.${customerId}`,
  });
  if (!account) return { account: null, links: [] as PortalLink[] };
  const { data: links } = await db.select<PortalLink>("portal_links", {
    select: "id,kind,status,expires_at,created_at,used_at",
    portal_account_id: `eq.${account.id}`,
    order: "created_at.desc",
    limit: 5,
  });
  return { account, links };
}

export async function listQuotations(f: { status?: string; currency?: string; q?: string; page?: number }) {
  const query: Query = {
    select:
      "id,number,enquiry_id,customer_id,currency,status,total,valid_until,issue_date,created_at,customer:customers(full_name,business_name),enquiry:enquiries(reference)",
    order: "created_at.desc",
    limit: PAGE,
    offset: Math.max(0, (f.page ?? 1) - 1) * PAGE,
  };
  if (f.status) query.status = `eq.${f.status}`;
  if (f.currency) query.currency = `eq.${f.currency}`;
  const q = f.q ? filterText(f.q) : "";
  if (q) query.number = `ilike.*${q}*`;
  const { data, total } = await db.select<Quotation>("quotations", query, { count: true });
  return { items: data.map((x) => ({ ...x, total: num(x.total) })), total: total ?? data.length };
}

export async function getQuotation(id: string) {
  const q = await db.one<Quotation>("quotations", {
    select: "*,customer:customers(*),enquiry:enquiries(reference,service),items:quotation_items(*)",
    id: `eq.${id}`,
  });
  if (!q) return null;
  const activity = await db.select<Activity>("activity_log", {
    quotation_id: `eq.${id}`,
    order: "created_at.desc",
  });
  return {
    quotation: {
      ...q,
      discount_value: num(q.discount_value),
      subtotal: num(q.subtotal),
      discount_amount: num(q.discount_amount),
      total: num(q.total),
      items: (q.items ?? [])
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
        .map((i) => ({
          ...i,
          quantity: num(i.quantity),
          unit_price: num(i.unit_price),
          line_total: num(i.line_total),
        })),
    },
    activity: activity.data,
  };
}

export async function listFollowUps(view: "open" | "done") {
  const { data } = await db.select<FollowUp>("follow_ups", {
    select: "*,customer:customers(full_name),enquiry:enquiries(reference)",
    done_at: view === "open" ? "is.null" : "not.is.null",
    order: view === "open" ? "due_at.asc" : "done_at.desc",
    limit: 200,
  });
  return data;
}

/** The most recent changes to the quotation settings, newest first. */
export async function listSettingsHistory(limit = 10) {
  const { data } = await db.select<Activity>("activity_log", {
    action: "eq.settings_changed",
    order: "created_at.desc",
    limit,
  });
  return data;
}

export async function getSettingsRow(): Promise<Settings> {
  const row = await db.one<Settings>("app_settings", { id: "eq.1" });
  return row ?? { quote_terms: "", default_validity_days: 30 };
}

export async function recentEnquiries(limit = 6) {
  const { data } = await db.select<Enquiry>("enquiries", {
    select: "id,reference,service,status,priority,customer_name,created_at",
    order: "created_at.desc",
    limit,
  });
  return data;
}

/** Follow-up activity for the reports page (Kampala dates, inclusive). */
export async function getFollowUpStats(from: string, to: string) {
  const start = `${from}T00:00:00+03:00`;
  const end = `${to}T23:59:59+03:00`;
  const count = async (query: Query) =>
    (await db.select("follow_ups", { select: "id", limit: 1, ...query }, { count: true })).total ?? 0;
  const [scheduled, completed, open, overdue] = await Promise.all([
    count({ and: `(created_at.gte.${start},created_at.lte.${end})` }),
    count({ and: `(done_at.gte.${start},done_at.lte.${end})` }),
    count({ done_at: "is.null" }),
    count({ done_at: "is.null", due_at: `lt.${new Date().toISOString()}` }),
  ]);
  return { scheduled, completed, open, overdue };
}
