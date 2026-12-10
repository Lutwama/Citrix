import { Box, Button, Flex, Link, SimpleGrid, Stack, Table, Text } from "@chakra-ui/react";
import { Download } from "lucide-react";
import type { Metadata } from "next";
import NextLink from "next/link";
import {
  KeyValue,
  PortalPageHeader,
  QuoteStatusPill,
  Section,
  serviceName,
  WhatsAppButton,
} from "@/components/portal/dashboard";
import { Notice } from "@/components/portal/shell";
import { getSettings } from "@/lib/data";
import { amountOnly, fmtDate, money } from "@/lib/format";
import { getMyQuotation } from "@/lib/server/portal-data";

export const metadata: Metadata = { title: "Quotation" };
export const dynamic = "force-dynamic";

// Quotation detail (Phase 4C). Shows the stored line items and totals exactly
// as issued; nothing is recalculated here.

export default async function MyQuotation({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const [q, settings] = await Promise.all([getMyQuotation(number), getSettings()]);
  const quantity = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);

  const replyMessage =
    q.view === "expired"
      ? `Hello Citrix Solutions, my quotation ${q.number} has expired. Could you send me an updated one?`
      : `Hello Citrix Solutions, I'm writing about quotation ${q.number}.`;

  return (
    <>
      <PortalPageHeader
        back={{ href: "/portal/quotations", label: "My quotations" }}
        title={q.number}
        description={q.title ?? undefined}
        actions={
          <>
            <QuoteStatusPill view={q.view} />
            <Button asChild size="sm" rounded="full" colorPalette="brand">
              {/* A plain link: the PDF route checks the session and ownership itself. */}
              <a href={`/portal/quotations/${q.number}/pdf`}>
                <Download size={16} /> Download PDF
              </a>
            </Button>
          </>
        }
      />

      <Stack gap={{ base: 5, md: 6 }}>
        {q.view === "awaiting" && (
          <Notice tone="info">
            To accept this quotation or ask for changes, reply to us on WhatsApp and mention {q.number}.
          </Notice>
        )}
        {q.view === "expired" && (
          <Notice tone="warning">
            This quotation passed its valid-until date on {fmtDate(q.validUntil)}. Prices may have changed. Message
            us on WhatsApp and we will send you an updated quotation.
          </Notice>
        )}

        <Section>
          <SimpleGrid columns={{ base: 1, sm: 2, md: 4 }} gap={5}>
            <KeyValue label="Issued">{fmtDate(q.issueDate)}</KeyValue>
            <KeyValue label="Valid until">{fmtDate(q.validUntil)}</KeyValue>
            <KeyValue label="Currency">{q.currency}</KeyValue>
            {q.requestRef ? (
              <KeyValue label="For request">
                <Link asChild color="brand.700" fontWeight="600">
                  <NextLink href={`/portal/requests/${q.requestRef}`}>{q.requestRef}</NextLink>
                </Link>
                {q.service && (
                  <Text fontSize="sm" color="fg.muted">
                    {serviceName(q.service)}
                  </Text>
                )}
              </KeyValue>
            ) : null}
          </SimpleGrid>
        </Section>

        <Section title="Items">
          {/* Wider screens: a table. Phones: one card per line. */}
          <Box display={{ base: "none", md: "block" }}>
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>Description</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Qty</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Unit price ({q.currency})</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Amount ({q.currency})</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {q.items.map((i, n) => (
                  <Table.Row key={n}>
                    <Table.Cell whiteSpace="pre-wrap">{i.description}</Table.Cell>
                    <Table.Cell textAlign="end">{quantity(i.quantity)}</Table.Cell>
                    <Table.Cell textAlign="end" whiteSpace="nowrap">
                      {amountOnly(i.unitPrice, q.currency)}
                    </Table.Cell>
                    <Table.Cell textAlign="end" whiteSpace="nowrap">
                      {amountOnly(i.lineTotal, q.currency)}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Box>
          <Stack gap={3} display={{ base: "flex", md: "none" }}>
            {q.items.map((i, n) => (
              <Box key={n} borderWidth="1px" borderColor="line" rounded="xl" p={4}>
                <Text color="ink" whiteSpace="pre-wrap">
                  {i.description}
                </Text>
                <Flex justify="space-between" mt={2} gap={3} fontSize="sm">
                  <Text color="fg.muted">
                    {quantity(i.quantity)} × {money(i.unitPrice, q.currency)}
                  </Text>
                  <Text fontWeight="600" color="ink" whiteSpace="nowrap">
                    {money(i.lineTotal, q.currency)}
                  </Text>
                </Flex>
              </Box>
            ))}
          </Stack>

          <Stack gap={2} mt={5} ml="auto" maxW={{ md: "sm" }} borderTopWidth="1px" borderColor="line" pt={4}>
            <Flex justify="space-between" gap={4}>
              <Text color="fg.muted">Subtotal</Text>
              <Text color="ink">{money(q.subtotal, q.currency)}</Text>
            </Flex>
            {q.discountAmount > 0 && (
              <Flex justify="space-between" gap={4}>
                <Text color="fg.muted">Discount{q.discountType === "percent" ? ` (${q.discountValue}%)` : ""}</Text>
                <Text color="ink">− {money(q.discountAmount, q.currency)}</Text>
              </Flex>
            )}
            <Flex justify="space-between" gap={4} pt={1}>
              <Text fontWeight="700" color="heading">
                Total
              </Text>
              <Text fontWeight="700" color="heading" fontSize="lg">
                {money(q.total, q.currency)}
              </Text>
            </Flex>
          </Stack>
        </Section>

        {(q.notes?.trim() || q.terms?.trim()) && (
          <SimpleGrid columns={{ base: 1, md: q.notes?.trim() && q.terms?.trim() ? 2 : 1 }} gap={{ base: 5, md: 6 }}>
            {q.notes?.trim() && (
              <Section title="Notes">
                <Text color="ink" whiteSpace="pre-wrap" fontSize="sm">
                  {q.notes}
                </Text>
              </Section>
            )}
            {q.terms?.trim() && (
              <Section title="Terms">
                <Text color="fg.muted" whiteSpace="pre-wrap" fontSize="sm">
                  {q.terms}
                </Text>
              </Section>
            )}
          </SimpleGrid>
        )}

        {settings.whatsapp && (
          <Section>
            <Stack direction={{ base: "column", md: "row" }} justify="space-between" align={{ md: "center" }} gap={3}>
              <Text color="ink">
                {q.view === "expired"
                  ? "Would you like an updated quotation?"
                  : q.view === "awaiting"
                    ? "Ready to go ahead, or want something changed?"
                    : "Questions about this quotation?"}
              </Text>
              <WhatsAppButton number={settings.whatsapp} message={replyMessage}>
                {q.view === "expired" ? "Ask for an update" : "Reply on WhatsApp"}
              </WhatsAppButton>
            </Stack>
          </Section>
        )}
      </Stack>
    </>
  );
}
