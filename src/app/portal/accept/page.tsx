import { Button } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { SetPasswordForm } from "@/components/portal/forms";
import { Notice, PortalCard, PortalFrame } from "@/components/portal/shell";
import { db } from "@/lib/server/db";
import { digest, isLinkToken, isPortalConfigured } from "@/lib/server/portal-auth";

// Invitation and password-reset links land here. Opening the page only checks
// the link; nothing is used up until the customer submits their new password,
// so WhatsApp's link preview cannot spend the invitation.

export const metadata: Metadata = { title: "Set your password", referrer: "no-referrer" };
export const dynamic = "force-dynamic";

type Check = { state: string; kind: "invite" | "reset" | null; email: string | null; full_name: string | null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AcceptPage({ searchParams }: { searchParams: Promise<{ i?: string; t?: string }> }) {
  const { i = "", t = "" } = await searchParams;

  let check: Check | null = null;
  if (isPortalConfigured && UUID.test(i) && isLinkToken(t)) {
    const rows = await db.rpc<Check[]>("portal_check_link", { p_link: i, p_digest: digest(t) }).catch(() => []);
    check = rows[0] ?? null;
  }
  const state = check?.state ?? "invalid";

  if (state === "ok" && check) {
    const invite = check.kind === "invite";
    const first = (check.full_name ?? "").split(/\s+/)[0];
    return (
      <PortalFrame>
        <PortalCard
          title={invite ? "Welcome to your customer portal" : "Choose a new password"}
          intro={
            invite
              ? `${first ? `Hello ${first}, you` : "You"} have been invited by Citrix Solutions. Create a password to activate your account.`
              : "Create a new password for your Citrix Solutions customer account."
          }
          backToSite={false}
        >
          {invite && (
            <Notice tone="info">
              Invitation received. This link works once and expires 24 hours after it was sent.
            </Notice>
          )}
          <SetPasswordForm
            link={i}
            token={t}
            email={check.email ?? ""}
            submitLabel={invite ? "Create password and sign in" : "Save new password"}
          />
        </PortalCard>
      </PortalFrame>
    );
  }

  const messages: Record<string, { title: string; text: string }> = {
    expired: {
      title: "This link has expired",
      text: "For your security, links expire after 24 hours. Please ask Citrix Solutions to send you a new one on WhatsApp.",
    },
    used: {
      title: "This link has already been used",
      text: "Your password is already set. Sign in with your email and password, or ask Citrix Solutions for a new link.",
    },
    revoked: {
      title: "This link is no longer valid",
      text: "A newer link has been sent, or this one was cancelled. Please use the latest link from Citrix Solutions.",
    },
    disabled: {
      title: "This account has been disabled",
      text: "Please contact Citrix Solutions on WhatsApp or by phone.",
    },
    invalid: {
      title: "This link isn't valid",
      text: "Please check that you opened the full link, or ask Citrix Solutions to send you a new one.",
    },
  };
  const m = messages[state] ?? messages.invalid;
  return (
    <PortalFrame>
      <PortalCard title={m.title} intro={m.text}>
        <Button asChild colorPalette="brand" rounded="full" alignSelf="flex-start">
          <NextLink href="/portal/login">Go to sign in</NextLink>
        </Button>
      </PortalCard>
    </PortalFrame>
  );
}
