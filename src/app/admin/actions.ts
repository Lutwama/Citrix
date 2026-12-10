"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { QuotationNotice } from "@/emails/enquiry-emails";
import { getSettings } from "@/lib/data";
import { LINK_HOURS } from "@/lib/portal";
import { PRIORITIES, STATUSES, statusLabel } from "@/lib/enquiry";
import { fmtDate, kampalaToday, money, whatsappDigits } from "@/lib/format";
import { login, logout, requireAdmin } from "@/lib/server/auth";
import { getSettingsRow } from "@/lib/server/admin-data";
import { db } from "@/lib/server/db";
import { sendCustomerEmail } from "@/lib/server/email";
import { digest, portalBaseUrl } from "@/lib/server/portal-auth";
import { AuthApiError, generateLink, setUserBanned } from "@/lib/server/supabase-auth";
import { quotationPdf } from "@/lib/server/quotation-pdf";

// Every action checks the admin session first. Inputs are validated with Zod,
// and database errors are reported as plain messages without internal details.

export type ActionState = { ok?: boolean; error?: string; message?: string };

const uuid = z.uuid();

async function log(entry: {
  enquiry_id?: string | null;
  customer_id?: string | null;
  quotation_id?: string | null;
  action: string;
  details?: object;
}) {
  await db.insert("activity_log", { details: {}, ...entry }).catch((e) => console.error("[activity]", e));
}

function failed(e: unknown): ActionState {
  console.error("[admin action]", e);
  const msg = e instanceof Error ? e.message : "";
  // Messages raised on purpose by our database functions are safe to show.
  if (/Only draft quotations|not found/i.test(msg)) return { error: msg };
  return { error: "Something went wrong. Please try again." };
}

// ---------------------------------------------------------------------------
// Sign in / out
// ---------------------------------------------------------------------------

export async function loginAction(_: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };
  const result = await login(email, password);
  if (!result.ok) return { error: result.error };
  redirect("/admin");
}

export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}

// ---------------------------------------------------------------------------
// Enquiries
// ---------------------------------------------------------------------------

const enquiryUpdate = z.object({
  id: uuid,
  status: z.enum(STATUSES.map((s) => s.value) as [string, ...string[]]),
  priority: z.enum(PRIORITIES.map((p) => p.value) as [string, ...string[]]),
});

export async function updateEnquiryAction(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = enquiryUpdate.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Choose a valid status and priority." };
  const { id, status, priority } = parsed.data;
  try {
    const current = await db.one<{ status: string; priority: string; customer_id: string }>("enquiries", {
      select: "status,priority,customer_id",
      id: `eq.${id}`,
    });
    if (!current) return { error: "Enquiry not found." };
    if (current.status === status && current.priority === priority) return { ok: true, message: "No changes." };
    await db.update("enquiries", { id: `eq.${id}` }, { status, priority });
    if (current.status !== status) {
      await log({
        enquiry_id: id,
        customer_id: current.customer_id,
        action: "status_changed",
        details: { from: current.status, to: status },
      });
    }
    if (current.priority !== priority) {
      await log({
        enquiry_id: id,
        customer_id: current.customer_id,
        action: "priority_changed",
        details: { from: current.priority, to: priority },
      });
    }
    revalidatePath(`/admin/enquiries/${id}`);
    return { ok: true, message: `Saved: ${statusLabel(status)}, ${priority} priority.` };
  } catch (e) {
    return failed(e);
  }
}

const noteInput = z
  .object({
    enquiry_id: z.union([z.literal(""), uuid]).optional(),
    customer_id: z.union([z.literal(""), uuid]).optional(),
    body: z.string().trim().min(1, "Write a note first.").max(5000),
  })
  .refine((v) => v.enquiry_id || v.customer_id);

export async function addNoteAction(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = noteInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Write a note first." };
  const { enquiry_id, customer_id, body } = parsed.data;
  try {
    await db.insert("notes", { enquiry_id: enquiry_id || null, customer_id: customer_id || null, body });
    await log({ enquiry_id: enquiry_id || null, customer_id: customer_id || null, action: "note_added" });
    if (enquiry_id) revalidatePath(`/admin/enquiries/${enquiry_id}`);
    if (customer_id) revalidatePath(`/admin/customers/${customer_id}`);
    return { ok: true, message: "Note added." };
  } catch (e) {
    return failed(e);
  }
}

const followUpInput = z.object({
  enquiry_id: z.union([z.literal(""), uuid]).optional(),
  customer_id: uuid,
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date."),
  due_time: z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}$/)]).optional(),
  note: z.string().trim().min(1, "Say what the follow-up is for.").max(1000),
});

export async function addFollowUpAction(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = followUpInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the follow-up details." };
  const { enquiry_id, customer_id, due_date, due_time, note } = parsed.data;
  try {
    const [row] = await db.insert<{ id: string }>("follow_ups", {
      enquiry_id: enquiry_id || null,
      customer_id,
      due_at: `${due_date}T${due_time || "09:00"}:00+03:00`,
      note,
    });
    await log({
      enquiry_id: enquiry_id || null,
      customer_id,
      action: "follow_up_scheduled",
      details: { due: due_date, follow_up_id: row?.id },
    });
    revalidatePath("/admin", "layout");
    return { ok: true, message: `Follow-up scheduled for ${fmtDate(due_date)}.` };
  } catch (e) {
    return failed(e);
  }
}

export async function completeFollowUpAction(form: FormData) {
  await requireAdmin();
  const id = uuid.safeParse(form.get("id"));
  if (!id.success) return;
  const [row] = await db.update<{ enquiry_id: string | null; customer_id: string }>(
    "follow_ups",
    { id: `eq.${id.data}`, done_at: "is.null" },
    { done_at: new Date().toISOString() },
  );
  if (row) await log({ enquiry_id: row.enquiry_id, customer_id: row.customer_id, action: "follow_up_done" });
  revalidatePath("/admin", "layout");
}

// ---------------------------------------------------------------------------
// Quotations
// ---------------------------------------------------------------------------

const quotationInput = z
  .object({
    id: z.union([z.literal(""), uuid]).optional(),
    enquiry_id: z.union([z.literal(""), uuid]).optional(),
    customer_id: uuid,
    currency: z.enum(["UGX", "USD"]),
    title: z.string().trim().max(160).optional().default(""),
    valid_until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a validity date."),
    discount_type: z.enum(["none", "percent", "amount"]),
    discount_value: z.coerce.number().min(0).max(1e12),
    notes: z.string().trim().max(3000).optional().default(""),
    terms: z.string().trim().max(5000).optional().default(""),
    items: z
      .array(
        z.object({
          description: z.string().trim().min(1, "Every line needs a description.").max(500),
          quantity: z.coerce.number().positive("Quantities must be more than 0.").max(1e9),
          unit_price: z.coerce.number().min(0, "Prices can't be negative.").max(1e12),
        }),
      )
      .min(1, "Add at least one line.")
      .max(50),
  })
  .superRefine((v, ctx) => {
    if (v.currency === "UGX" && v.items.some((i) => !Number.isInteger(i.unit_price)))
      ctx.addIssue({ code: "custom", message: "UGX prices must be whole shillings." });
    if (v.discount_type === "percent" && v.discount_value > 100)
      ctx.addIssue({ code: "custom", message: "A percentage discount can't be more than 100%." });
  });

export async function saveQuotationAction(input: unknown): Promise<ActionState & { id?: string }> {
  await requireAdmin();
  const parsed = quotationInput.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the quotation." };
  const v = parsed.data;
  try {
    const id = await db.rpc<string>("save_quotation", {
      p: { ...v, id: v.id || null, enquiry_id: v.enquiry_id || null },
    });
    if (!v.id && v.enquiry_id) {
      // A first draft moves a new or reviewed enquiry on to "Quotation Prepared".
      const e = await db.one<{ status: string }>("enquiries", { select: "status", id: `eq.${v.enquiry_id}` });
      if (e && ["new", "under_review", "awaiting_info"].includes(e.status)) {
        await db.update("enquiries", { id: `eq.${v.enquiry_id}` }, { status: "quotation_prepared" });
        await log({
          enquiry_id: v.enquiry_id,
          customer_id: v.customer_id,
          action: "status_changed",
          details: { from: e.status, to: "quotation_prepared" },
        });
      }
    }
    if (v.id)
      await log({
        quotation_id: id,
        customer_id: v.customer_id,
        enquiry_id: v.enquiry_id || null,
        action: "quotation_updated",
      });
    revalidatePath(`/admin/quotations/${id}`);
    return { ok: true, id, message: "Quotation saved." };
  } catch (e) {
    return failed(e);
  }
}

type QuoteRow = {
  id: string;
  number: string;
  status: string;
  currency: "UGX" | "USD";
  total: number;
  valid_until: string | null;
  enquiry_id: string | null;
  customer_id: string;
  customer: { full_name: string; email: string } | null;
  items: { id: string }[];
};

async function loadQuote(id: string) {
  return db.one<QuoteRow>("quotations", {
    select:
      "id,number,status,currency,total,valid_until,enquiry_id,customer_id,customer:customers(full_name,email),items:quotation_items(id)",
    id: `eq.${id}`,
  });
}

export async function issueQuotationAction(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = uuid.safeParse(form.get("id"));
  if (!id.success) return { error: "Quotation not found." };
  const sendEmail = form.get("send_email") === "on";
  try {
    const q = await loadQuote(id.data);
    if (!q) return { error: "Quotation not found." };
    if (q.status !== "draft") return { error: "This quotation has already been issued." };
    if (!q.items.length) return { error: "Add at least one line before issuing." };
    if (!q.valid_until) return { error: "Set a validity date before issuing." };
    // Issue date in Kampala time. Only update if still a draft, so it can't be
    // issued twice. The database saves the effective terms with the quotation in
    // this same update (migration 0007) and returns them.
    const updated = await db.update<{ terms: string | null }>(
      "quotations",
      { id: `eq.${q.id}`, status: "eq.draft" },
      {
        status: "issued",
        issue_date: kampalaToday(),
        issued_at: new Date().toISOString(),
      },
    );
    if (!updated.length) return { error: "This quotation has already been issued." };
    const termsSaved = Boolean(updated[0]?.terms?.trim());
    await log({
      quotation_id: q.id,
      enquiry_id: q.enquiry_id,
      customer_id: q.customer_id,
      action: "quotation_issued",
      details: { number: q.number, terms_saved: termsSaved },
    });

    if (q.enquiry_id) {
      const e = await db.one<{ status: string }>("enquiries", { select: "status", id: `eq.${q.enquiry_id}` });
      if (e && !["approved", "in_progress", "completed", "declined", "cancelled"].includes(e.status)) {
        await db.update("enquiries", { id: `eq.${q.enquiry_id}` }, { status: "quotation_sent" });
        await log({
          enquiry_id: q.enquiry_id,
          customer_id: q.customer_id,
          action: "status_changed",
          details: { from: e.status, to: "quotation_sent" },
        });
      }
    }

    let message = `Quotation ${q.number} issued ${termsSaved ? "with terms" : "without terms"}.`;
    if (sendEmail && q.customer?.email) {
      const settings = await getSettings();
      const pdf = await quotationPdf(q.id);
      const result = await sendCustomerEmail(
        q.customer.email,
        `Quotation ${q.number} from Citrix Solutions`,
        QuotationNotice({
          name: q.customer.full_name,
          number: q.number,
          total: money(Number(q.total), q.currency),
          validUntil: fmtDate(q.valid_until),
          phone: settings.phone,
        }),
        pdf ? [{ filename: `${q.number}.pdf`, content: Buffer.from(pdf) }] : undefined,
      );
      if (result.sent) {
        await log({
          quotation_id: q.id,
          customer_id: q.customer_id,
          action: "quotation_emailed",
          details: { to: q.customer.email },
        });
        message += ` Emailed to ${q.customer.email}.`;
      } else {
        await log({
          quotation_id: q.id,
          enquiry_id: q.enquiry_id,
          customer_id: q.customer_id,
          action: "quotation_email_failed",
          details: { reason: result.reason },
        });
        message += ` Not emailed (${result.reason}). Download the PDF and send it on WhatsApp or email.`;
      }
    }
    revalidatePath(`/admin/quotations/${q.id}`);
    return { ok: true, message };
  } catch (e) {
    return failed(e);
  }
}

export async function respondQuotationAction(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = uuid.safeParse(form.get("id"));
  const response = z.enum(["accepted", "rejected"]).safeParse(form.get("response"));
  if (!id.success || !response.success) return { error: "Choose accepted or rejected." };
  try {
    const q = await loadQuote(id.data);
    if (!q) return { error: "Quotation not found." };
    if (q.status !== "issued") return { error: "Only issued quotations can be accepted or rejected." };
    await db.update(
      "quotations",
      { id: `eq.${q.id}`, status: "eq.issued" },
      {
        status: response.data,
        responded_at: new Date().toISOString(),
      },
    );
    await log({
      quotation_id: q.id,
      enquiry_id: q.enquiry_id,
      customer_id: q.customer_id,
      action: `quotation_${response.data}`,
    });
    if (q.enquiry_id && response.data === "accepted") {
      const e = await db.one<{ status: string }>("enquiries", { select: "status", id: `eq.${q.enquiry_id}` });
      if (e && ["quotation_prepared", "quotation_sent", "under_review", "awaiting_info", "new"].includes(e.status)) {
        await db.update("enquiries", { id: `eq.${q.enquiry_id}` }, { status: "approved" });
        await log({
          enquiry_id: q.enquiry_id,
          customer_id: q.customer_id,
          action: "status_changed",
          details: { from: e.status, to: "approved" },
        });
      }
    }
    revalidatePath(`/admin/quotations/${q.id}`);
    return { ok: true, message: response.data === "accepted" ? "Marked as accepted." : "Marked as rejected." };
  } catch (e) {
    return failed(e);
  }
}

export async function deleteDraftQuotationAction(form: FormData) {
  await requireAdmin();
  const id = uuid.safeParse(form.get("id"));
  if (!id.success) return;
  const q = await loadQuote(id.data);
  if (!q || q.status !== "draft") return;
  await db.remove("quotations", { id: `eq.${q.id}`, status: "eq.draft" });
  await log({
    enquiry_id: q.enquiry_id,
    customer_id: q.customer_id,
    action: "quotation_draft_deleted",
    details: { number: q.number },
  });
  redirect(q.enquiry_id ? `/admin/enquiries/${q.enquiry_id}` : "/admin/quotations");
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

const settingsInput = z.object({
  quote_terms: z.string().trim().max(5000),
  default_validity_days: z.coerce.number().int().min(1).max(365),
});

export async function saveSettingsAction(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = settingsInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const tooLong = parsed.error.issues.some((i) => i.path[0] === "quote_terms");
    return { error: tooLong ? "Terms can be at most 5,000 characters." : "Validity must be between 1 and 365 days." };
  }
  try {
    const before = await getSettingsRow();
    await db.update("app_settings", { id: "eq.1" }, parsed.data);
    // Settings history: who changed what, with the previous values, only when
    // something actually changed. The Settings page lists the last 10.
    const changes: Record<string, { from: string | number; to: string | number }> = {};
    if ((before.quote_terms ?? "") !== parsed.data.quote_terms)
      changes.quote_terms = { from: before.quote_terms ?? "", to: parsed.data.quote_terms };
    if (Number(before.default_validity_days) !== parsed.data.default_validity_days)
      changes.default_validity_days = {
        from: Number(before.default_validity_days),
        to: parsed.data.default_validity_days,
      };
    if (Object.keys(changes).length) {
      await log({ action: "settings_changed", details: { by: admin.email, ...changes } });
    }
    revalidatePath("/admin/settings");
    return {
      ok: true,
      message: Object.keys(changes).length ? "Settings saved." : "Nothing changed.",
    };
  } catch (e) {
    return failed(e);
  }
}

// ---------------------------------------------------------------------------
// Customer portal access (Phase 4B)
// ---------------------------------------------------------------------------

export type PortalLinkState = ActionState & { link?: string; linkId?: string; whatsapp?: string; expires?: string };

type CustomerRow = { id: string; full_name: string; email: string; phone: string };
type AccountRow = { id: string; status: string; auth_user_id: string | null; email: string };

const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();

function whatsappShare(c: CustomerRow, link: string, kind: "invite" | "reset") {
  const first = c.full_name.split(/\s+/)[0];
  const text =
    kind === "invite"
      ? `Hello ${first}, this is Citrix Solutions. Here is your secure link to set up your customer portal account:\n\n${link}\n\nThe link works once and expires in ${LINK_HOURS} hours. Please don't share it.`
      : `Hello ${first}, this is Citrix Solutions. Here is your secure link to choose a new portal password:\n\n${link}\n\nThe link works once and expires in ${LINK_HOURS} hours. Please don't share it.`;
  return `https://wa.me/${whatsappDigits(c.phone)}?text=${encodeURIComponent(text)}`;
}

/** Creates (or re-sends) an invitation, or a password-reset link, and returns it once for copying. */
export async function portalLinkAction(_: PortalLinkState, form: FormData): Promise<PortalLinkState> {
  await requireAdmin();
  const parsed = z.object({ customer_id: uuid, kind: z.enum(["invite", "reset"]) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Invalid request." };
  const { customer_id, kind } = parsed.data;

  try {
    const customer = await db.one<CustomerRow>("customers", {
      select: "id,full_name,email,phone",
      id: `eq.${customer_id}`,
    });
    if (!customer) return { error: "Customer not found." };
    const email = customer.email.trim().toLowerCase();
    if (email === adminEmail) {
      return { error: "This email belongs to the administrator and cannot be given customer portal access." };
    }
    const account = await db.one<AccountRow>("portal_accounts", {
      select: "id,status,auth_user_id,email",
      customer_id: `eq.${customer_id}`,
    });
    if (account?.status === "disabled") return { error: "Portal access is disabled. Re-enable it first." };
    if (kind === "invite" && account?.status === "active") {
      return { error: "This customer already has an active account. Send a password reset link instead." };
    }
    if (kind === "reset" && (account?.status !== "active" || !account.auth_user_id)) {
      return { error: "Password reset links are only for active accounts. Send an invitation instead." };
    }

    let generated: { userId: string; hashedToken: string };
    try {
      generated = await generateLink(kind === "invite" ? "invite" : "recovery", account?.email ?? email);
    } catch (e) {
      if (e instanceof AuthApiError && (e.code === "email_exists" || e.status === 422)) {
        return {
          error:
            "This email already has a sign-in account that is not linked to this customer. Check the email address, or contact support.",
        };
      }
      throw e;
    }
    if (account?.auth_user_id && account.auth_user_id !== generated.userId) {
      return { error: "The sign-in account doesn't match this customer. Nothing was changed." };
    }

    const rows = await db.rpc<{ link_id: string; expires_at: string; resent: boolean }[]>("portal_issue_link", {
      p: {
        customer_id,
        auth_user_id: generated.userId,
        kind,
        token_digest: digest(generated.hashedToken),
        hours: LINK_HOURS,
      },
    });
    const issued = rows[0];
    if (!issued) throw new Error("No link recorded");
    // The link is shown to the administrator once and never stored or logged.
    const link = `${portalBaseUrl()}/portal/accept?i=${issued.link_id}&t=${generated.hashedToken}`;
    revalidatePath(`/admin/customers/${customer_id}`);
    return {
      ok: true,
      message:
        kind === "reset"
          ? "Password reset link created. Copy it or share it on WhatsApp."
          : issued.resent
            ? "New invitation created. The previous link no longer works."
            : "Invitation created. Copy it or share it on WhatsApp.",
      link,
      linkId: issued.link_id,
      whatsapp: whatsappShare(customer, link, kind),
      expires: issued.expires_at,
    };
  } catch (e) {
    return portalFailed(e);
  }
}

function portalFailed(e: unknown): ActionState {
  console.error("[portal admin]", e instanceof Error ? e.message : e);
  const msg = e instanceof Error ? e.message : "";
  if (/already has an active|disabled|only for active|mismatch|not found/i.test(msg)) return { error: msg + "." };
  return { error: "Something went wrong. Please try again." };
}

/** Disables or re-enables a customer's portal access. */
export async function portalAccessAction(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = z
    .object({ customer_id: uuid, enabled: z.enum(["true", "false"]) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Invalid request." };
  const enabled = parsed.data.enabled === "true";
  try {
    const account = await db.one<AccountRow>("portal_accounts", {
      select: "id,status,auth_user_id,email",
      customer_id: `eq.${parsed.data.customer_id}`,
    });
    if (!account) return { error: "This customer has no portal account." };
    // Supabase refuses sign-in for banned users; the website also checks the account on every request.
    let banNote = "";
    if (account.auth_user_id) {
      try {
        await setUserBanned(account.auth_user_id, !enabled);
      } catch (e) {
        console.error("[portal ban]", e instanceof Error ? e.message : e);
        banNote = " (Supabase Auth could not be updated; the website still blocks access.)";
        if (enabled) return { error: "Supabase Auth could not re-enable the sign-in. Please try again." };
      }
    }
    await db.rpc("portal_set_access", { p_account: account.id, p_enabled: enabled });
    revalidatePath(`/admin/customers/${parsed.data.customer_id}`);
    return {
      ok: true,
      message: enabled
        ? "Portal access re-enabled."
        : `Portal access disabled. The customer has been signed out everywhere.${banNote}`,
    };
  } catch (e) {
    return portalFailed(e);
  }
}

// ---------------------------------------------------------------------------
// Enquiries flagged for review (S1): the customer profile only changes here
// ---------------------------------------------------------------------------

export async function reviewEnquiryAction(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = z.object({ id: uuid, apply: z.enum(["true", "false"]) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Invalid request." };
  const { id } = parsed.data;
  const apply = parsed.data.apply === "true";
  try {
    const e = await db.one<{
      customer_id: string;
      customer_name: string;
      business_name: string | null;
      customer_phone: string | null;
      customer_country: string | null;
      customer_preferred_channel: string | null;
      needs_review: boolean;
      reference: string;
    }>("enquiries", {
      select:
        "customer_id,customer_name,business_name,customer_phone,customer_country,customer_preferred_channel,needs_review,reference",
      id: `eq.${id}`,
    });
    if (!e) return { error: "Enquiry not found." };
    if (apply) {
      if (!e.customer_phone || !e.customer_country || !e.customer_preferred_channel) {
        return { error: "This enquiry has no submitted contact details to apply." };
      }
      await db.update(
        "customers",
        { id: `eq.${e.customer_id}` },
        {
          full_name: e.customer_name,
          phone: e.customer_phone,
          country: e.customer_country,
          preferred_channel: e.customer_preferred_channel,
          ...(e.business_name ? { business_name: e.business_name } : {}),
        },
      );
      await log({
        enquiry_id: id,
        customer_id: e.customer_id,
        action: "customer_profile_updated",
        details: { from_enquiry: e.reference },
      });
    }
    await db.update("enquiries", { id: `eq.${id}` }, { needs_review: false, reviewed_at: new Date().toISOString() });
    if (!apply) await log({ enquiry_id: id, customer_id: e.customer_id, action: "enquiry_review_cleared" });
    revalidatePath(`/admin/enquiries/${id}`);
    return { ok: true, message: apply ? "Customer profile updated from this enquiry." : "Marked as reviewed." };
  } catch (e) {
    return failed(e);
  }
}
