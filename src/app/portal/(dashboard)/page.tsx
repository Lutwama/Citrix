import { Box, Button, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import {
  MoneyByCurrency,
  PortalEmpty,
  PortalPageHeader,
  QuotationList,
  RequestList,
  Section,
  StatCard,
  StatGrid,
  ViewAllLink,
  WhatsAppButton,
} from "@/components/portal/dashboard";
import { Notice } from "@/components/portal/shell";
import { getSettings } from "@/lib/data";
import { getMyOverview } from "@/lib/server/portal-data";

export const metadata: Metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

export default async function PortalOverview({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const [o, settings, { welcome }] = await Promise.all([getMyOverview(), getSettings(), searchParams]);
  const first = o.session.name.split(/\s+/)[0] || "there";
  const nothingYet = o.requestsTotal === 0 && o.quotationsTotal === 0;

  return (
    <Stack gap={{ base: 5, md: 7 }}>
      {welcome === "new" && <Notice tone="success">Your password has been created and your account is active.</Notice>}
      {welcome === "reset" && <Notice tone="success">Your new password has been saved.</Notice>}

      <PortalPageHeader
        title={`Hello ${first}`}
        description={
          <>
            {o.session.business ? `${o.session.name} · ${o.session.business}` : o.session.name}
            <Box as="span" display="block">
              Here is where your requests and quotations with Citrix Solutions stand.
            </Box>
          </>
        }
      />

      <StatGrid>
        <StatCard label="Requests" value={o.requestsTotal} hint="All your requests" href="/portal/requests" />
        <StatCard label="Open requests" value={o.requestsOpen} hint="Not yet completed" href="/portal/requests" />
        <StatCard label="Quotations" value={o.quotationsTotal} hint="Issued to you" href="/portal/quotations" />
        <StatCard
          label="Awaiting your reply"
          value={o.quotationsAwaiting}
          hint={o.quotationsAwaiting ? <MoneyByCurrency amounts={o.awaitingByCurrency} /> : "Nothing waiting"}
          href="/portal/quotations"
        />
      </StatGrid>

      {nothingYet ? (
        <Section>
          <PortalEmpty
            title="Nothing here yet"
            action={
              <Stack direction={{ base: "column", sm: "row" }} gap={3}>
                <Button asChild rounded="full" colorPalette="brand">
                  <NextLink href="/contact">Request a quote</NextLink>
                </Button>
                {settings.whatsapp && (
                  <WhatsAppButton number={settings.whatsapp} message="Hello Citrix Solutions, " variant="outline">
                    Chat on WhatsApp
                  </WhatsAppButton>
                )}
              </Stack>
            }
          >
            When you send us a request using the email address on this account, it will appear here, together with
            any quotations we issue for it.
          </PortalEmpty>
        </Section>
      ) : (
        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={{ base: 5, md: 6 }} alignItems="start">
          <Section
            title="Recent requests"
            actions={o.requestsTotal > 0 && <ViewAllLink href="/portal/requests">All requests</ViewAllLink>}
          >
            {o.recentRequests.length ? (
              <RequestList items={o.recentRequests} />
            ) : (
              <PortalEmpty title="No requests yet" />
            )}
          </Section>
          <Section
            title="Recent quotations"
            actions={o.quotationsTotal > 0 && <ViewAllLink href="/portal/quotations">All quotations</ViewAllLink>}
          >
            {o.recentQuotations.length ? (
              <QuotationList items={o.recentQuotations} />
            ) : (
              <PortalEmpty title="No quotations yet">
                When we issue a quotation for one of your requests, it will appear here.
              </PortalEmpty>
            )}
          </Section>
        </SimpleGrid>
      )}

      {settings.whatsapp && !nothingYet && (
        <Box bg="surface" rounded="2xl" p={{ base: 4, md: 6 }} borderWidth="1px" borderColor="line">
          <Stack direction={{ base: "column", md: "row" }} justify="space-between" align={{ md: "center" }} gap={3}>
            <Text color="ink">
              Questions about a request or quotation? Our team replies fastest on WhatsApp.
            </Text>
            <WhatsAppButton number={settings.whatsapp} message="Hello Citrix Solutions, I have a question about my account.">
              Chat on WhatsApp
            </WhatsAppButton>
          </Stack>
        </Box>
      )}
    </Stack>
  );
}
