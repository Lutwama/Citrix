import { Box, HStack } from "@chakra-ui/react";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { z } from "zod";
import { QuotationBuilder } from "@/components/admin/quotation-builder";
import { EmptyState, PageHeader, Panel, TextLink } from "@/components/admin/ui";
import { SERVICE_NAMES, type ServiceSlug } from "@/lib/enquiry";
import { addDays, kampalaToday } from "@/lib/format";
import { getEnquiry, getSettingsRow } from "@/lib/server/admin-data";

export const metadata: Metadata = { title: "New quotation" };

export default async function NewQuotationPage({ searchParams }: { searchParams: Promise<{ enquiry?: string }> }) {
  const { enquiry } = await searchParams;
  const found = enquiry && z.uuid().safeParse(enquiry).success ? await getEnquiry(enquiry) : null;

  if (!found) {
    return (
      <>
        <PageHeader title="New quotation" />
        <Panel>
          <EmptyState title="Start from an enquiry">
            Quotations are linked to a customer&apos;s enquiry. Open an enquiry and choose “Create quotation”.
          </EmptyState>
          <Box textAlign="center">
            <TextLink href="/admin/enquiries">Go to enquiries</TextLink>
          </Box>
        </Panel>
      </>
    );
  }

  const settings = await getSettingsRow();
  const e = found.enquiry;
  const serviceName = SERVICE_NAMES[e.service as ServiceSlug] ?? e.service;

  return (
    <>
      <Box mb={3}>
        <TextLink href={`/admin/enquiries/${e.id}`}>
          <HStack as="span" gap={1} display="inline-flex">
            <ArrowLeft size={14} /> {e.reference}
          </HStack>
        </TextLink>
      </Box>
      <PageHeader
        title="New quotation"
        description={`For ${e.customer.full_name}${e.customer.business_name ? ` (${e.customer.business_name})` : ""} · ${serviceName} · ${e.reference}`}
      />
      <Panel>
        <QuotationBuilder
          defaultTerms={settings.quote_terms}
          initial={{
            enquiry_id: e.id,
            customer_id: e.customer_id,
            currency: e.customer.country === "Uganda" ? "UGX" : "USD",
            title: serviceName,
            valid_until: addDays(kampalaToday(), settings.default_validity_days || 30),
            discount_type: "none",
            discount_value: "",
            notes: "",
            terms: "",
            items: [{ description: "", quantity: "1", unit_price: "" }],
          }}
        />
      </Panel>
    </>
  );
}
