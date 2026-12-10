import { Link, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { KeyValue, PortalPageHeader, Section, WhatsAppButton } from "@/components/portal/dashboard";
import { ChangePasswordForm, PortalLogoutButton } from "@/components/portal/forms";
import { getSettings } from "@/lib/data";
import { CHANNELS } from "@/lib/enquiry";
import { fmtDate } from "@/lib/format";
import { getMyAccount } from "@/lib/server/portal-data";

export const metadata: Metadata = { title: "Account" };
export const dynamic = "force-dynamic";

// Account (Phase 4C). The profile is read-only (D2): changes are requested on
// WhatsApp so the team can check them. The password can be changed here (D3).

export default async function MyAccount() {
  const [{ session, customer: c, account }, settings] = await Promise.all([getMyAccount(), getSettings()]);
  const channel = CHANNELS.find((x) => x.value === c.preferred_channel)?.label ?? c.preferred_channel;

  return (
    <>
      <PortalPageHeader title="Account" description="Your details and sign-in settings." />
      <Stack gap={{ base: 5, md: 6 }}>
        <Section title="Your details">
          <Stack gap={5}>
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={5}>
              <KeyValue label="Name">{c.full_name}</KeyValue>
              <KeyValue label="Business">{c.business_name || "—"}</KeyValue>
              <KeyValue label="Email (used to sign in)">{c.email}</KeyValue>
              <KeyValue label="Phone">{c.phone}</KeyValue>
              <KeyValue label="Country">{c.country}</KeyValue>
              <KeyValue label="Preferred contact">{channel}</KeyValue>
            </SimpleGrid>
            <Stack
              direction={{ base: "column", md: "row" }}
              justify="space-between"
              align={{ md: "center" }}
              gap={3}
              bg="surface.mist"
              rounded="xl"
              p={4}
            >
              <Text color="ink" fontSize="sm">
                Something out of date? Message us and our team will update your details for you.
              </Text>
              {settings.whatsapp && (
                <WhatsAppButton
                  number={settings.whatsapp}
                  message={`Hello Citrix Solutions, please update the details on my customer portal account (${session.email}): `}
                  variant="outline"
                >
                  Ask us to update
                </WhatsAppButton>
              )}
            </Stack>
          </Stack>
        </Section>

        <Section title="Change password">
          <Stack gap={4}>
            <Text color="fg.muted" fontSize="sm">
              Enter your current password, then choose a new one. Other devices signed in to your account will be
              signed out.
            </Text>
            <ChangePasswordForm email={session.email} />
            <Text fontSize="sm" color="fg.muted">
              Forgotten your current password?{" "}
              <Link asChild color="brand.700" fontWeight="600">
                <NextLink href="/portal/forgot">Request a reset link</NextLink>
              </Link>
            </Text>
          </Stack>
        </Section>

        <Section title="Sign-in activity">
          <Stack gap={5}>
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={5}>
              <KeyValue label="Account active since">{fmtDate(account?.activated_at)}</KeyValue>
              <KeyValue label="Last signed in">{fmtDate(account?.last_sign_in_at)}</KeyValue>
            </SimpleGrid>
            <Stack direction={{ base: "column", sm: "row" }} align={{ sm: "center" }} gap={3}>
              <PortalLogoutButton />
              <Text fontSize="sm" color="fg.muted">
                Signing out ends your session on every device.
              </Text>
            </Stack>
          </Stack>
        </Section>
      </Stack>
    </>
  );
}
