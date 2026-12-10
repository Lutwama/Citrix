import { Box, Button, Flex, HStack, Stack, Table, Text } from "@chakra-ui/react";
import { ArrowLeft, Download, Eye, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa6";
import { z } from "zod";
import { deleteDraftQuotationAction } from "@/app/admin/actions";
import { IssueQuotationForm, RespondQuotationForm } from "@/components/admin/forms";
import { QuotationBuilder } from "@/components/admin/quotation-builder";
import { describeActivity, KeyValue, PageHeader, Panel, QuoteStatusBadge, TextLink } from "@/components/admin/ui";
import { amountOnly, fmtDate, fmtDateTime, money, whatsappDigits } from "@/lib/format";
import { effectiveTerms } from "@/lib/quote-terms";
import { getQuotation, getSettingsRow } from "@/lib/server/admin-data";
import { emailStatus } from "@/lib/server/email";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return { title: "Quotation" };
  const found = await getQuotation(id).catch(() => null);
  return { title: found ? found.quotation.number : "Quotation" };
}

export default async function QuotationPage({ params }: Props) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [found, settings] = await Promise.all([getQuotation(id), getSettingsRow()]);
  if (!found) notFound();
  const { quotation: q, activity } = found;
  const c = q.customer;
  const isDraft = q.status === "draft";
  // The same rule as the PDF and the customer portal.
  const terms = effectiveTerms(q, settings.quote_terms);
  const pdfHref = `/admin/quotations/${q.id}/pdf`;
  const waText = `Hello ${c?.full_name.split(" ")[0] ?? ""}, here is quotation ${q.number} from Citrix Solutions for ${money(q.total, q.currency)}, valid until ${fmtDate(q.valid_until)}. I'm attaching the PDF.`;
  const waHref = c ? `https://wa.me/${whatsappDigits(c.phone)}?text=${encodeURIComponent(waText)}` : "";
  const emailNote = !emailStatus.customerEmails
    ? "Customer emails are switched off until a sending domain is verified. After issuing, download the PDF and send it on WhatsApp or from your email."
    : "";

  return (
    <>
      <Box mb={3}>
        <TextLink href={q.enquiry_id ? `/admin/enquiries/${q.enquiry_id}` : "/admin/quotations"}>
          <HStack as="span" gap={1} display="inline-flex">
            <ArrowLeft size={14} /> {q.enquiry?.reference ?? "Quotations"}
          </HStack>
        </TextLink>
      </Box>
      <PageHeader
        title={q.number}
        description={`${c?.full_name ?? ""}${c?.business_name ? ` (${c.business_name})` : ""} · ${money(q.total, q.currency)}`}
        actions={
          <>
            <Button asChild size="sm" variant="outline" colorPalette="brand">
              <a href={`${pdfHref}?view=1`} target="_blank" rel="noopener noreferrer">
                <Eye size={16} /> {isDraft ? "Preview PDF" : "View PDF"}
              </a>
            </Button>
            <Button asChild size="sm" colorPalette="brand">
              <a href={pdfHref}>
                <Download size={16} /> Download
              </a>
            </Button>
            {!isDraft && waHref && (
              <Button asChild size="sm" bg="#25D366" color="white" _hover={{ bg: "#1EBE5A" }}>
                <a href={waHref} target="_blank" rel="noopener noreferrer">
                  <FaWhatsapp /> WhatsApp
                </a>
              </Button>
            )}
          </>
        }
      />
      <HStack gap={2} mb={6} mt={-3}>
        <QuoteStatusBadge status={q.status} />
        <Text fontSize="sm" color="fg.muted">
          {q.currency} · {isDraft ? `created ${fmtDate(q.created_at)}` : `issued ${fmtDate(q.issue_date)}`} · valid
          until {fmtDate(q.valid_until)}
        </Text>
      </HStack>

      <Flex gap={6} direction={{ base: "column", xl: "row" }} align="flex-start">
        <Stack gap={6} flex="1" minW={0} w="full">
          {isDraft ? (
            <Panel title="Edit draft">
              <QuotationBuilder
                defaultTerms={settings.quote_terms}
                initial={{
                  id: q.id,
                  enquiry_id: q.enquiry_id,
                  customer_id: q.customer_id,
                  currency: q.currency,
                  title: q.title ?? "",
                  valid_until: q.valid_until ?? "",
                  discount_type: q.discount_type,
                  discount_value: q.discount_type === "none" ? "" : String(q.discount_value),
                  notes: q.notes ?? "",
                  terms: q.terms ?? "",
                  items: (q.items ?? []).map((i) => ({
                    description: i.description,
                    quantity: String(i.quantity),
                    unit_price: String(i.unit_price),
                  })),
                }}
              />
            </Panel>
          ) : (
            <Panel title={q.title ?? "Quotation"}>
              <Table.ScrollArea>
                <Table.Root size="sm">
                  <Table.Header>
                    <Table.Row>
                      <Table.ColumnHeader>#</Table.ColumnHeader>
                      <Table.ColumnHeader>Description</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="end">Qty</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="end">Unit price</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="end">Amount ({q.currency})</Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {(q.items ?? []).map((i, k) => (
                      <Table.Row key={i.id ?? k}>
                        <Table.Cell>{k + 1}</Table.Cell>
                        <Table.Cell whiteSpace="pre-wrap">{i.description}</Table.Cell>
                        <Table.Cell textAlign="end">{i.quantity}</Table.Cell>
                        <Table.Cell textAlign="end">{amountOnly(i.unit_price, q.currency)}</Table.Cell>
                        <Table.Cell textAlign="end" fontWeight="600">
                          {amountOnly(i.line_total ?? 0, q.currency)}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Table.ScrollArea>
              <Stack gap={1} mt={4} ms="auto" maxW="300px">
                <Flex justify="space-between" color="fg.muted">
                  <Text>Subtotal</Text>
                  <Text>{money(q.subtotal, q.currency)}</Text>
                </Flex>
                {q.discount_amount > 0 && (
                  <Flex justify="space-between" color="fg.muted">
                    <Text>Discount{q.discount_type === "percent" ? ` (${q.discount_value}%)` : ""}</Text>
                    <Text>− {money(q.discount_amount, q.currency)}</Text>
                  </Flex>
                )}
                <Flex
                  justify="space-between"
                  fontWeight="700"
                  fontSize="lg"
                  color="heading"
                  borderTopWidth="1px"
                  borderColor="line"
                  pt={2}
                >
                  <Text>Total</Text>
                  <Text>{money(q.total, q.currency)}</Text>
                </Flex>
              </Stack>
              <Stack gap={4} mt={6}>
                {q.notes && <KeyValue label="Notes">{q.notes}</KeyValue>}
                <KeyValue label="Terms & conditions">
                  {terms.text ?? (
                    <Text as="span" color="fg.muted">
                      None
                    </Text>
                  )}
                </KeyValue>
                <Text fontSize="xs" color="fg.muted" mt={-2}>
                  {terms.note}
                </Text>
              </Stack>
            </Panel>
          )}
          <Panel title="History">
            <Stack gap={3}>
              {activity.map((a) => (
                <Flex key={a.id} gap={3} fontSize="sm">
                  <Text color="fg.muted" whiteSpace="nowrap" minW="140px">
                    {fmtDateTime(a.created_at)}
                  </Text>
                  <Text color="ink">{describeActivity(a.action, a.details)}</Text>
                </Flex>
              ))}
            </Stack>
          </Panel>
        </Stack>

        <Stack gap={6} w={{ base: "full", xl: "320px" }} flexShrink={0}>
          {isDraft && (
            <Panel title="Issue">
              <Text fontSize="sm" color="fg.muted" mb={3}>
                Save your changes first. Once issued, the quotation is locked and its number and figures can no longer
                change.
              </Text>
              <IssueQuotationForm
                id={q.id}
                terms={terms}
                canEmail={emailStatus.customerEmails && Boolean(c?.email)}
                emailNote={emailNote}
              />
            </Panel>
          )}
          {q.status === "issued" && (
            <Panel title="Customer response">
              <Text fontSize="sm" color="fg.muted" mb={3}>
                Record the customer&apos;s answer. Accepting also moves the enquiry to Approved.
              </Text>
              <RespondQuotationForm id={q.id} />
            </Panel>
          )}
          {(q.status === "accepted" || q.status === "rejected") && (
            <Panel title="Response">
              <Text color="ink">
                {q.status === "accepted" ? "Accepted" : "Rejected"} on {fmtDate(q.responded_at)}.
              </Text>
            </Panel>
          )}
          {c && (
            <Panel title="Customer" actions={<TextLink href={`/admin/customers/${c.id}`}>Profile</TextLink>}>
              <Stack gap={1} fontSize="sm">
                <Text fontWeight="700" color="ink">
                  {c.full_name}
                </Text>
                {c.business_name && <Text>{c.business_name}</Text>}
                <Text>{c.email}</Text>
                <Text>{c.phone}</Text>
              </Stack>
            </Panel>
          )}
          {isDraft && (
            <Panel title="Delete draft">
              <form action={deleteDraftQuotationAction}>
                <input type="hidden" name="id" value={q.id} />
                <Button type="submit" size="sm" variant="outline" colorPalette="red">
                  <Trash2 size={16} /> Delete this draft
                </Button>
              </form>
              <Text fontSize="xs" color="fg.muted" mt={2}>
                Only drafts can be deleted. Issued quotations are kept for your records.
              </Text>
            </Panel>
          )}
        </Stack>
      </Flex>
    </>
  );
}
