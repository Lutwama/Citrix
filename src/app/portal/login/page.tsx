import { Link, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { redirect } from "next/navigation";
import { PortalLoginForm } from "@/components/portal/forms";
import { Notice, PortalCard, PortalFrame } from "@/components/portal/shell";
import { getPortalSession, isPortalConfigured } from "@/lib/server/portal-auth";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function PortalLoginPage({ searchParams }: { searchParams: Promise<{ signed_out?: string }> }) {
  if (await getPortalSession()) redirect("/portal");
  const { signed_out } = await searchParams;

  return (
    <PortalFrame>
      <PortalCard
        title="Customer sign in"
        intro="Sign in to follow your quotations and projects with Citrix Solutions."
      >
        {signed_out && <Notice tone="success">You have signed out.</Notice>}
        {isPortalConfigured ? (
          <>
            <PortalLoginForm />
            <Text fontSize="sm" color="fg.muted">
              <Link asChild color="brand.700" fontWeight="600" py={2} display="inline-block">
                <NextLink href="/portal/forgot">Forgot your password?</NextLink>
              </Link>
              <br />
              Accounts are by invitation only. If you are a customer and need access, contact us on WhatsApp.
            </Text>
          </>
        ) : (
          <Notice tone="warning">The customer portal isn&apos;t available right now. Please try again later.</Notice>
        )}
      </PortalCard>
    </PortalFrame>
  );
}
