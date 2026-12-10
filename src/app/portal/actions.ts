"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { TeamNotice } from "@/emails/enquiry-emails";
import { passwordProblem } from "@/lib/portal";
import { db } from "@/lib/server/db";
import { sendTeamAlert } from "@/lib/server/email";
import {
  clearPortalCookie,
  digest,
  getPortalSession,
  isLinkToken,
  isPortalConfigured,
  overLimit,
  portalBaseUrl,
  requirePortal,
  startPortalSession,
  type PortalAccountRow,
} from "@/lib/server/portal-auth";
import {
  AuthApiError,
  revokeSessions,
  signInWithPassword,
  updatePassword,
  verifyTokenHash,
} from "@/lib/server/supabase-auth";

// Customer portal actions. Messages never say whether an email address has an
// account, except after a correct password for a disabled account.

export type PortalState = { error?: string; message?: string };

const NOT_READY: PortalState = { error: "The customer portal isn't available right now. Please try again later." };
const WRONG: PortalState = { error: "Email or password is incorrect." };
const DISABLED: PortalState = {
  error: "This account has been disabled. Please contact Citrix Solutions on WhatsApp or by phone.",
};
const BUSY: PortalState = { error: "Too many attempts. Please wait 15 minutes and try again." };
const LINK_FAILED: PortalState = {
  error: "This link has expired or has already been used. Please ask Citrix Solutions for a new one.",
};

const emailSchema = z.email().max(254);

async function log(customerId: string, action: string, details: object = {}) {
  await db
    .insert("activity_log", { customer_id: customerId, action, details })
    .catch((e) => console.error("[portal activity]", e));
}

// ---------------------------------------------------------------------------
// Sign in
// ---------------------------------------------------------------------------

export async function portalLoginAction(_: PortalState, form: FormData): Promise<PortalState> {
  if (!isPortalConfigured) return NOT_READY;
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!emailSchema.safeParse(email).success || !password) return { error: "Enter your email and password." };

  if (await overLimit("portal_login", 10, 15 * 60)) return BUSY;
  if (await overLimit("portal_login_email", 5, 15 * 60, email)) return BUSY;

  let userId: string;
  try {
    const session = await signInWithPassword(email, password);
    userId = session.user.id;
    // The website keeps its own session; the Supabase one is not needed.
    await revokeSessions(session.access_token);
  } catch (e) {
    // Supabase only reports a ban after the password has been checked.
    if (e instanceof AuthApiError && e.code === "user_banned") return DISABLED;
    if (!(e instanceof AuthApiError) || e.status >= 500) console.error("[portal login]", e);
    return WRONG;
  }

  const account = await db
    .one<PortalAccountRow>("portal_accounts", {
      select: "id,customer_id,auth_user_id,email,status,session_version",
      auth_user_id: `eq.${userId}`,
    })
    .catch(() => null);
  // No portal account (for example the administrator's own login) looks like a wrong password.
  if (!account || account.status === "invited") return WRONG;
  if (account.status === "disabled") return DISABLED;

  await db.update("portal_accounts", { id: `eq.${account.id}` }, { last_sign_in_at: new Date().toISOString() });
  await log(account.customer_id, "portal_signed_in");
  await startPortalSession({ id: account.id, auth_user_id: userId, session_version: account.session_version });
  redirect("/portal");
}

// ---------------------------------------------------------------------------
// Accept an invitation / set a new password (same form, both link types)
// ---------------------------------------------------------------------------

const linkSchema = z.object({ link: z.uuid(), token: z.string().refine(isLinkToken) });

type LinkCheck = {
  state: "ok" | "invalid" | "expired" | "used" | "revoked" | "disabled";
  kind: "invite" | "reset" | null;
  portal_account_id: string | null;
  auth_user_id: string | null;
  email: string | null;
  full_name: string | null;
};

export async function setPasswordAction(_: PortalState, form: FormData): Promise<PortalState> {
  if (!isPortalConfigured) return NOT_READY;
  const parsed = linkSchema.safeParse({ link: form.get("link"), token: form.get("token") });
  if (!parsed.success) return LINK_FAILED;
  const { link, token } = parsed.data;
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");

  if (await overLimit("portal_link", 10, 15 * 60)) return BUSY;

  const rows = await db
    .rpc<LinkCheck[]>("portal_check_link", { p_link: link, p_digest: digest(token) })
    .catch(() => []);
  const check = rows[0];
  if (!check || check.state === "invalid") return LINK_FAILED;
  if (check.state === "disabled") return DISABLED;
  if (check.state !== "ok" || !check.auth_user_id) return LINK_FAILED;

  if (password !== confirm) return { error: "The two passwords don't match." };
  const problem = passwordProblem(password, check.email ?? "");
  if (problem) return { error: problem };

  // The token is only spent here, when the customer submits the form. Opening
  // the link (or WhatsApp fetching a preview of it) does not use it up.
  let accessToken: string;
  try {
    const session = await verifyTokenHash(check.kind === "invite" ? "invite" : "recovery", token);
    accessToken = session.access_token;
    if (session.user.id !== check.auth_user_id) {
      await revokeSessions(accessToken);
      console.error("[portal link] Auth user does not match the portal account");
      return LINK_FAILED;
    }
  } catch (e) {
    if (!(e instanceof AuthApiError) || e.status >= 500) console.error("[portal link verify]", e);
    return LINK_FAILED;
  }

  try {
    await updatePassword(accessToken, password);
  } catch (e) {
    await revokeSessions(accessToken);
    if (e instanceof AuthApiError && (e.code === "weak_password" || e.status === 422)) {
      return {
        error:
          "Supabase did not accept that password. Ask Citrix Solutions for a new link and choose a longer password.",
      };
    }
    console.error("[portal set password]", e);
    return { error: "We couldn't save your password. Please ask Citrix Solutions for a new link." };
  }
  await revokeSessions(accessToken);

  let done: { portal_account_id: string; customer_id: string; auth_user_id: string; session_version: number };
  try {
    const completed = await db.rpc<(typeof done)[]>("portal_complete_link", { p_link: link, p_digest: digest(token) });
    done = completed[0];
    if (!done) throw new Error("no row");
  } catch (e) {
    console.error("[portal complete link]", e);
    return LINK_FAILED;
  }

  await startPortalSession({
    id: done.portal_account_id,
    auth_user_id: done.auth_user_id,
    session_version: done.session_version,
  });
  redirect(`/portal?welcome=${check.kind === "invite" ? "new" : "reset"}`);
}

// ---------------------------------------------------------------------------
// Forgot password: without a business email domain, the team sends the reset
// link on WhatsApp. The request reaches the team as a follow-up and an email.
// ---------------------------------------------------------------------------

export async function forgotPasswordAction(_: PortalState, form: FormData): Promise<PortalState> {
  if (!isPortalConfigured) return NOT_READY;
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!emailSchema.safeParse(email).success) return { error: "Enter the email address you sign in with." };
  if (await overLimit("portal_forgot", 3, 60 * 60)) return BUSY;

  const done: PortalState = {
    message:
      "Thank you. If this email has a portal account, Citrix Solutions will send you a password reset link on WhatsApp or contact you by phone.",
  };

  const account = await db
    .one<PortalAccountRow>("portal_accounts", {
      select: "id,customer_id,status,email,customer:customers(full_name,business_name)",
      email: `eq.${email}`,
      status: "eq.active",
    })
    .catch(() => null);
  if (!account) return done;
  // One request per account per hour reaches the team; extra ones are ignored quietly.
  if (await overLimit("portal_forgot_account", 1, 60 * 60, account.id)) return done;

  const due = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  await db
    .insert("follow_ups", {
      customer_id: account.customer_id,
      due_at: due,
      note: "Customer asked for a portal password reset. Open the customer page → Portal access → Send password reset link, then share it on WhatsApp.",
    })
    .catch((e) => console.error("[portal forgot follow-up]", e));
  await log(account.customer_id, "portal_reset_requested");
  await sendTeamAlert(
    `Portal password reset requested — ${account.customer?.full_name ?? email}`,
    TeamNotice({
      heading: "A customer asked for a portal password reset",
      text: "Open the customer's page, choose Send password reset link under Portal access, and share the link on WhatsApp. A follow-up has been added to the dashboard.",
      rows: [
        ["Customer", account.customer?.full_name],
        ["Business", account.customer?.business_name],
        ["Email", account.email],
      ],
      buttonLabel: "Open the customer",
      buttonUrl: `${portalBaseUrl()}/admin/customers/${account.customer_id}`,
    }),
  );
  return done;
}

// ---------------------------------------------------------------------------
// Change password while signed in (Phase 4C, D3). The current password is
// checked by Supabase Auth itself; the new one must meet the same rules as an
// invitation or reset. Afterwards every other device is signed out and this
// one gets a fresh session. Passwords are never logged or put in a message.
// ---------------------------------------------------------------------------

export async function changePasswordAction(_: PortalState, form: FormData): Promise<PortalState> {
  if (!isPortalConfigured) return NOT_READY;
  const session = await requirePortal();
  const current = String(form.get("current") ?? "");
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");

  if (await overLimit("portal_password", 5, 15 * 60, session.accountId)) return BUSY;

  if (!current) return { error: "Enter your current password." };
  if (password !== confirm) return { error: "The two new passwords don't match." };
  if (password === current) return { error: "Choose a new password that is different from your current one." };
  const problem = passwordProblem(password, session.email);
  if (problem) return { error: problem };

  let accessToken: string;
  try {
    const auth = await signInWithPassword(session.email, current);
    accessToken = auth.access_token;
    if (auth.user.id !== session.authUserId) {
      await revokeSessions(accessToken);
      console.error("[portal change password] Auth user does not match the portal account");
      return { error: "We couldn't change your password. Please sign out, sign in again and retry." };
    }
  } catch (e) {
    if (e instanceof AuthApiError && e.code === "user_banned") return DISABLED;
    if (!(e instanceof AuthApiError) || e.status >= 500) {
      console.error("[portal change password sign-in]", e);
      return { error: "We couldn't check your current password just now. Please try again in a few minutes." };
    }
    return { error: "Your current password is incorrect." };
  }

  try {
    await updatePassword(accessToken, password);
  } catch (e) {
    await revokeSessions(accessToken);
    if (e instanceof AuthApiError && (e.code === "weak_password" || e.status === 422)) {
      return { error: "That password wasn't accepted. Please choose a longer password with letters and numbers." };
    }
    console.error("[portal change password update]", e);
    return { error: "We couldn't change your password just now. Your current password still works." };
  }
  // Ends every Supabase session of this user, including the one used above.
  await revokeSessions(accessToken);

  // Sign out every other device (their cookies carry the old session version),
  // then give this device a new session.
  let othersSignedOut = true;
  try {
    await db.rpc("portal_end_sessions", { p_account: session.accountId });
    const account = await db.one<PortalAccountRow>("portal_accounts", {
      select: "id,customer_id,auth_user_id,email,status,session_version",
      id: `eq.${session.accountId}`,
    });
    if (!account || account.status !== "active" || !account.auth_user_id) throw new Error("account not active");
    await startPortalSession({
      id: account.id,
      auth_user_id: account.auth_user_id,
      session_version: account.session_version,
    });
  } catch (e) {
    othersSignedOut = false;
    console.error("[portal change password sessions]", e);
  }
  await log(session.customerId, "portal_password_changed");

  return othersSignedOut
    ? { message: "Your password has been changed. Any other devices signed in to your account have been signed out." }
    : {
        message:
          "Your password has been changed. Please sign out and sign in again with your new password on this and any other device.",
      };
}

// ---------------------------------------------------------------------------
// Sign out: ends this and every other session of the account
// ---------------------------------------------------------------------------

export async function portalLogoutAction() {
  const session = await getPortalSession();
  if (session) {
    await db.rpc("portal_end_sessions", { p_account: session.accountId }).catch((e) => console.error(e));
    await log(session.customerId, "portal_signed_out");
  }
  await clearPortalCookie();
  redirect("/portal/login?signed_out=1");
}
