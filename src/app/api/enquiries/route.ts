import { after, NextResponse, type NextRequest } from "next/server";
import { EnquiryAlert, EnquiryConfirmation } from "@/emails/enquiry-emails";
import { getSettings } from "@/lib/data";
import { ATTACHMENT_RULES, CHANNELS, describeDetails, SERVICE_NAMES, validateEnquiry } from "@/lib/enquiry";
import { clientKey } from "@/lib/server/auth";
import { db, DbError, isDatabaseConfigured, storage } from "@/lib/server/db";
import { sendCustomerEmail, sendTeamAlert } from "@/lib/server/email";
import { siteUrl } from "@/lib/seo";

export const runtime = "nodejs";

const FAIL = "We couldn't submit your enquiry right now. Please try again, or reach us on WhatsApp or by phone.";

const fail = (error: string, status: number, extra: object = {}) => NextResponse.json({ error, ...extra }, { status });

// File checks: real type from the first bytes, never the name or the browser's claim.
function sniff(bytes: Uint8Array): string | null {
  const b = (i: number) => bytes[i];
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(0, 5) === "%PDF-") return "application/pdf";
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return "image/jpeg";
  if (b(0) === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  // .docx is a zip; check the archive contains Word's main document.
  if (b(0) === 0x50 && b(1) === 0x4b && b(2) === 0x03 && b(3) === 0x04) {
    const head = new TextDecoder("latin1").decode(bytes.slice(0, Math.min(bytes.length, 64 * 1024)));
    if (head.includes("word/") || head.includes("[Content_Types].xml")) {
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    }
  }
  return null;
}

function safeName(name: string, ext: string) {
  const base = name
    .replace(/\.[^.]*$/, "")
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `${base || "file"}${ext}`;
}

export async function POST(req: NextRequest) {
  if (!isDatabaseConfigured) return fail(FAIL, 503);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("Your files are too large. Please keep attachments under 4 MB in total.", 413);
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(String(form.get("payload") ?? "{}"));
  } catch {
    return fail("Please check the form and try again.", 400);
  }

  const result = validateEnquiry(payload);
  if (!result.ok) return fail("Please check the highlighted fields.", 400, { errors: result.errors });
  const data = result.data;

  // Spam traps: hidden field filled in, or the form sent within 3 seconds of opening.
  const age = Date.now() - data.started_at;
  if (data.website || age < 3000 || age > 24 * 3600 * 1000) {
    return fail("We couldn't accept this submission. Please reload the page and try again.", 400);
  }

  try {
    // A resent form (double-click, retry after a dropped connection) returns the original enquiry.
    const existing = await db.one<{ reference: string }>("enquiries", {
      select: "reference",
      submission_key: `eq.${data.submission_key}`,
    });
    if (existing) return NextResponse.json({ ok: true, reference: existing.reference });

    const limited = await db.rpc<boolean>("check_rate_limit", {
      p_bucket: "enquiry",
      p_key_hash: await clientKey(),
      p_max: 5,
      p_window_seconds: 60 * 60,
    });
    if (limited) {
      return fail("You've sent several enquiries in a short time. Please wait a while or contact us on WhatsApp.", 429);
    }
  } catch (e) {
    console.error("[enquiry] pre-check failed", e);
    return fail(FAIL, 503);
  }

  // Validate and store attachments privately.
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > ATTACHMENT_RULES.maxFiles) {
    return fail(`Please attach up to ${ATTACHMENT_RULES.maxFiles} files.`, 400);
  }
  if (files.reduce((n, f) => n + f.size, 0) > ATTACHMENT_RULES.maxTotalBytes) {
    return fail("Please keep attachments under 4 MB in total. Larger files can be sent on WhatsApp or by email.", 413);
  }
  const uploads: { path: string; name: string; type: string; size: number; bytes: Uint8Array }[] = [];
  for (const [i, file] of files.entries()) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = sniff(bytes);
    if (!type || !(type in ATTACHMENT_RULES.types)) {
      return fail(`"${file.name}" isn't a supported file. Please use PDF, JPG, PNG, WEBP or DOCX.`, 400);
    }
    const name = safeName(file.name, ATTACHMENT_RULES.types[type]);
    uploads.push({ path: `enquiries/${data.submission_key}/${i + 1}-${name}`, name, type, size: bytes.length, bytes });
  }

  const stored: string[] = [];
  try {
    for (const u of uploads) {
      await storage.upload(u.path, u.bytes, u.type);
      stored.push(u.path);
    }
  } catch (e) {
    console.error("[enquiry] upload failed", e);
    await storage.remove(stored).catch(() => undefined);
    return fail("We couldn't upload your files. Please try again, or send them to us on WhatsApp.", 502);
  }

  let saved: { enquiry_id: string; reference: string; customer_id: string; is_new: boolean };
  try {
    const rows = await db.rpc<(typeof saved)[]>("submit_enquiry", {
      p: {
        submission_key: data.submission_key,
        full_name: data.full_name,
        business_name: data.business_name,
        email: data.email,
        phone: data.phone,
        country: data.country,
        preferred_channel: data.preferred_channel,
        service: data.service,
        description: data.description,
        budget: data.budget,
        preferred_date: data.preferred_date,
        details: data.details,
        attachments: uploads.map(({ path, name, type, size }) => ({ path, name, type, size })),
      },
    });
    saved = rows[0];
    if (!saved?.reference) throw new DbError("No reference returned", 500);
  } catch (e) {
    console.error("[enquiry] save failed", e);
    await storage.remove(stored).catch(() => undefined);
    return fail(FAIL, 503);
  }

  // Saved. Notifications are best-effort and never turn a saved enquiry into an
  // error; they are sent after the response so the customer isn't kept waiting.
  if (saved.is_new)
    after(async () => {
      const service = SERVICE_NAMES[data.service];
      const settings = await getSettings().catch(() => null);
      const channel = CHANNELS.find((c) => c.value === data.preferred_channel)?.label;
      const [alert, confirmation] = await Promise.all([
        sendTeamAlert(
          `New enquiry ${saved.reference}: ${service} — ${data.full_name}`,
          EnquiryAlert({
            reference: saved.reference,
            service,
            rows: [
              ["Name", data.full_name],
              ["Business", data.business_name],
              ["Email", data.email],
              ["Phone", data.phone],
              ["Country", data.country],
              ["Preferred contact", channel],
              ["Budget", data.budget],
              ["Preferred completion", data.preferred_date],
            ],
            details: describeDetails(data.service, data.details),
            description: data.description,
            attachments: uploads.length,
            dashboardUrl: `${siteUrl}/admin/enquiries/${saved.enquiry_id}`,
          }),
          data.email,
        ),
        sendCustomerEmail(
          data.email,
          `We've received your enquiry ${saved.reference} — Citrix Solutions`,
          EnquiryConfirmation({
            name: data.full_name,
            reference: saved.reference,
            service,
            phone: settings?.phone ?? "",
          }),
        ),
      ]);
      // Record what happened to the emails in the enquiry's history, so a failed
      // alert is visible in the dashboard and not only in the server logs.
      const entries = [
        {
          action: alert.sent ? "alert_email_sent" : "alert_email_failed",
          details: alert.sent ? {} : { reason: alert.reason },
        },
        ...(confirmation.sent
          ? [{ action: "confirmation_email_sent", details: { to: data.email } }]
          : confirmation.reason !== "customer emails are switched off"
            ? [{ action: "confirmation_email_failed", details: { reason: confirmation.reason } }]
            : []),
      ];
      await db
        .insert(
          "activity_log",
          entries.map((e) => ({ ...e, enquiry_id: saved.enquiry_id, customer_id: saved.customer_id })),
        )
        .catch((e) => console.error("[enquiry] could not record email outcome", e));
    });

  return NextResponse.json({ ok: true, reference: saved.reference });
}
