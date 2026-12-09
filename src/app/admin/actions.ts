"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { QuotationNotice } from "@/emails/enquiry-emails";
import { getSettings } from "@/lib/data";
import { PRIORITIES, STATUSES, statusLabel } from "@/lib/enquiry";
import { fmtDate, money } from "@/lib/format";
import { login, logout, requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { sendCustomerEmail } from "@/lib/server/email";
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
    const today = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
    // Only update if still a draft, so it can't be issued twice.
    const updated = await db.update(
      "quotations",
      { id: `eq.${q.id}`, status: "eq.draft" },
      {
        status: "issued",
        issue_date: today,
        issued_at: new Date().toISOString(),
      },
    );
    if (!updated.length) return { error: "This quotation has already been issued." };
    await log({
      quotation_id: q.id,
      enquiry_id: q.enquiry_id,
      customer_id: q.customer_id,
      action: "quotation_issued",
      details: { number: q.number },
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

    let message = `Quotation ${q.number} issued.`;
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
  await requireAdmin();
  const parsed = settingsInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Validity must be between 1 and 365 days." };
  try {
    await db.update("app_settings", { id: "eq.1" }, parsed.data);
    revalidatePath("/admin/settings");
    return { ok: true, message: "Settings saved." };
  } catch (e) {
    return failed(e);
  }
}
