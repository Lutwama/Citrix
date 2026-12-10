import "server-only";
import type { ReactElement } from "react";
import { Resend } from "resend";

// Transactional email through Resend.
//
//   RESEND_API_KEY        required for any email
//   QUOTE_TO_EMAIL        where new-enquiry alerts go (comma-separated)
//   QUOTE_FROM_EMAIL      sender; must use a domain verified in Resend.
//                         Without a domain, leave it unset: Resend's test
//                         sender can only deliver to your own Resend address.
//   SEND_CUSTOMER_EMAILS  "true" once a domain is verified, to also email
//                         customers (confirmations and quotations).
//
// Every email sent from anywhere except the live site (Vercel previews, local
// development) has "[TEST]" in front of its subject, so test alerts that land
// in the team inbox can never be mistaken for real enquiries.

const apiKey = process.env.RESEND_API_KEY ?? "";
const from = process.env.QUOTE_FROM_EMAIL || "Citrix Solutions <onboarding@resend.dev>";
export const isLiveSite = process.env.VERCEL_ENV === "production";
const subjectLabel = isLiveSite ? "" : "[TEST] ";
const teamTo = (process.env.QUOTE_TO_EMAIL ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export const emailStatus = {
  configured: Boolean(apiKey),
  teamAlerts: Boolean(apiKey && teamTo.length),
  customerEmails: Boolean(apiKey && process.env.SEND_CUSTOMER_EMAILS === "true" && process.env.QUOTE_FROM_EMAIL),
  from,
  teamTo,
};

type Send = {
  to: string[];
  subject: string;
  react: ReactElement;
  replyTo?: string;
  attachments?: { filename: string; content: Buffer }[];
};

async function send({ to, subject, react, replyTo, attachments }: Send) {
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to,
    subject: subjectLabel + subject,
    react,
    replyTo,
    attachments,
  });
  if (error) throw new Error(error.message);
}

/** Alert the team. Never throws: a failed email must not lose a saved enquiry. */
export async function sendTeamAlert(
  subject: string,
  react: ReactElement,
  replyTo?: string,
  attachments?: Send["attachments"],
) {
  if (!emailStatus.teamAlerts) return { sent: false, reason: "not configured" };
  try {
    await send({ to: teamTo, subject, react, replyTo, attachments });
    return { sent: true };
  } catch (e) {
    console.error("[email] team alert failed", e);
    return { sent: false, reason: (e as Error).message };
  }
}

/** Email a customer, only when customer emails are switched on. Never throws. */
export async function sendCustomerEmail(
  to: string,
  subject: string,
  react: ReactElement,
  attachments?: Send["attachments"],
) {
  if (!emailStatus.customerEmails) return { sent: false, reason: "customer emails are switched off" };
  try {
    await send({ to: [to], subject, react, attachments, replyTo: teamTo[0] });
    return { sent: true };
  } catch (e) {
    console.error("[email] customer email failed", e);
    return { sent: false, reason: (e as Error).message };
  }
}
