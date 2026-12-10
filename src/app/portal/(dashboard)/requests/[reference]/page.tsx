import { Box, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import {
  KeyValue,
  PortalEmpty,
  PortalPageHeader,
  QuotationList,
  RequestStatusPill,
  Section,
  serviceName,
  WhatsAppButton,
} from "@/components/portal/dashboard";
import { getSettings } from "@/lib/data";
import { describeDetails } from "@/lib/enquiry";
import { fmtDate } from "@/lib/format";
import { requestStatus } from "@/lib/portal-status";
import { getMyRequest } from "@/lib/server/portal-data";

export const metadata: Metadata = { title: "Request" };
export const dynamic = "force-dynamic";

export default async function MyRequest({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  // Looks up "this reference AND the signed-in customer"; anything else is a 404.
  const [{ request: r, quotations }, settings] = await Promise.all([getMyRequest(reference), getSettings()]);
  const status = requestStatus(r.status);
  const details = describeDetails(r.service, r.details);

  return (
    <>
      <PortalPageHeader
        back={{ href: "/portal/requests", label: "My requests" }}
        title={r.reference}
        description={serviceName(r.service)}
        actions={<RequestStatusPill status={r.status} />}
      />
      <Stack gap={{ base: 5, md: 6 }}>
        <Section>
          <Stack gap={5}>
            {status.help && (
              <Box bg="surface.mist" rounded="xl" p={4}>
                <Text color="ink" fontWeight="600">
                  {status.label}
                </Text>
                <Text color="fg.muted" fontSize="sm" mt={1}>
                  {status.help}
                </Text>
              </Box>
            )}
            <SimpleGrid columns={{ base: 1, sm: 2, md: 3 }} gap={5}>
              <KeyValue label="Reference">{r.reference}</KeyValue>
              <KeyValue label="Service">{serviceName(r.service)}</KeyValue>
              <KeyValue label="Submitted">{fmtDate(r.created_at)}</KeyValue>
              {r.budget && <KeyValue label="Budget">{r.budget}</KeyValue>}
              {r.preferred_date && <KeyValue label="Preferred date">{fmtDate(r.preferred_date)}</KeyValue>}
            </SimpleGrid>
          </Stack>
        </Section>

        <Section title="What you asked for">
          <Stack gap={5}>
            <Text color="ink" whiteSpace="pre-wrap" wordBreak="break-word">
              {r.description}
            </Text>
            {details.length > 0 && (
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={5}>
                {details.map((d) => (
                  <KeyValue key={d.label} label={d.label}>
                    {d.value}
                  </KeyValue>
                ))}
              </SimpleGrid>
            )}
          </Stack>
        </Section>

        <Section title="Quotations for this request">
          {quotations.length ? (
            <QuotationList items={quotations} />
          ) : (
            <PortalEmpty title="No quotation yet">
              When we issue a quotation for this request, it will appear here.
            </PortalEmpty>
          )}
        </Section>

        {settings.whatsapp && (
          <Section>
            <Stack direction={{ base: "column", md: "row" }} justify="space-between" align={{ md: "center" }} gap={3}>
              <Text color="ink">Need to add something or ask about this request?</Text>
              <WhatsAppButton
                number={settings.whatsapp}
                message={`Hello Citrix Solutions, I have a question about my request ${r.reference}.`}
              >
                Message us on WhatsApp
              </WhatsAppButton>
            </Stack>
          </Section>
        )}
      </Stack>
    </>
  );
}
