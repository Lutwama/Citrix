import { Box, Button, Flex, HStack, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa6";
import { z } from "zod";
import { FollowUpForm, NoteForm } from "@/components/admin/forms";
import { PortalAccessPanel } from "@/components/admin/portal-access";
import {
  describeActivity,
  KeyValue,
  PageHeader,
  Panel,
  QuoteStatusBadge,
  StatusBadge,
  TextLink,
} from "@/components/admin/ui";
import { CHANNELS, SERVICE_NAMES, type ServiceSlug } from "@/lib/enquiry";
import { addDays, fmtDate, fmtDateTime, kampalaToday, money, whatsappDigits } from "@/lib/format";
import { getCustomer } from "@/lib/server/admin-data";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({ params }: Props) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const found = await getCustomer(id);
  if (!found) notFound();
  const { customer: c, enquiries, quotations, notes, followUps, activity, portal } = found;
  const isAdminEmail = c.email.trim().toLowerCase() === (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const waHref = `https://wa.me/${whatsappDigits(c.phone)}?text=${encodeURIComponent(`Hello ${c.full_name.split(" ")[0]}, this is Citrix Solutions.`)}`;

  return (
    <>
      <Box mb={3}>
        <TextLink href="/admin/customers">
          <HStack as="span" gap={1} display="inline-flex">
            <ArrowLeft size={14} /> Customers
          </HStack>
        </TextLink>
      </Box>
      <PageHeader
        title={c.full_name}
        description={c.business_name ?? `Customer since ${fmtDate(c.created_at)}`}
        actions={
          <Button asChild size="sm" bg="#25D366" color="white" _hover={{ bg: "#1EBE5A" }}>
            <a href={waHref} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp /> WhatsApp
            </a>
          </Button>
        }
      />
      <Flex gap={6} direction={{ base: "column", xl: "row" }} align="flex-start">
        <Stack gap={6} flex="1" minW={0} w="full">
          <Panel title="Details">
            <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
              <KeyValue label="Email">{c.email}</KeyValue>
              <KeyValue label="Phone">{c.phone}</KeyValue>
              <KeyValue label="Country">{c.country}</KeyValue>
              <KeyValue label="Business">{c.business_name}</KeyValue>
              <KeyValue label="Prefers">
                {CHANNELS.find((x) => x.value === c.preferred_channel)?.label ?? c.preferred_channel}
              </KeyValue>
              <KeyValue label="Customer since">{fmtDate(c.created_at)}</KeyValue>
            </SimpleGrid>
          </Panel>
          <Panel title="Portal access">
            <PortalAccessPanel
              customerId={c.id}
              account={portal.account}
              links={portal.links}
              blockedReason={
                isAdminEmail
                  ? "This email belongs to the administrator, so it cannot be given customer portal access."
                  : undefined
              }
            />
          </Panel>
          <Panel title={`Enquiries (${enquiries.length})`}>
            <Stack gap={2}>
              {enquiries.map((e) => (
                <Flex
                  key={e.id}
                  justify="space-between"
                  align="center"
                  gap={3}
                  p={3}
                  rounded="lg"
                  bg="surface.mist"
                  flexWrap="wrap"
                >
                  <Box>
                    <TextLink href={`/admin/enquiries/${e.id}`}>{e.reference}</TextLink>
                    <Text fontSize="sm" color="fg.muted">
                      {SERVICE_NAMES[e.service as ServiceSlug] ?? e.service} · {fmtDate(e.created_at)}
                    </Text>
                  </Box>
                  <StatusBadge status={e.status} />
                </Flex>
              ))}
            </Stack>
          </Panel>
          <Panel title={`Quotations (${quotations.length})`}>
            {quotations.length === 0 ? (
              <Text fontSize="sm" color="fg.muted">
                No quotations yet.
              </Text>
            ) : (
              <Stack gap={2}>
                {quotations.map((q) => (
                  <Flex
                    key={q.id}
                    justify="space-between"
                    align="center"
                    gap={3}
                    p={3}
                    rounded="lg"
                    bg="surface.mist"
                    flexWrap="wrap"
                  >
                    <HStack gap={3}>
                      <TextLink href={`/admin/quotations/${q.id}`}>{q.number}</TextLink>
                      <QuoteStatusBadge status={q.status} />
                    </HStack>
                    <Text fontWeight="600">{money(q.total, q.currency)}</Text>
                  </Flex>
                ))}
              </Stack>
            )}
          </Panel>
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
        <Stack gap={6} w={{ base: "full", xl: "340px" }} flexShrink={0}>
          <Panel title="Notes about this customer">
            <NoteForm customerId={c.id} />
            <Stack gap={3} mt={notes.length ? 5 : 0}>
              {notes.map((n) => (
                <Box key={n.id} borderLeftWidth="3px" borderColor="brand.300" ps={3}>
                  <Text color="ink" whiteSpace="pre-wrap">
                    {n.body}
                  </Text>
                  <Text fontSize="xs" color="fg.muted" mt={1}>
                    {fmtDateTime(n.created_at)}
                    {n.enquiry_id ? " · on an enquiry" : ""}
                  </Text>
                </Box>
              ))}
            </Stack>
          </Panel>
          <Panel title="Follow-ups">
            <FollowUpForm customerId={c.id} defaultDate={addDays(kampalaToday(), 2)} />
            <Stack gap={2} mt={followUps.length ? 5 : 0}>
              {followUps.map((f) => (
                <Box key={f.id} fontSize="sm" opacity={f.done_at ? 0.6 : 1}>
                  <Text color="ink" textDecoration={f.done_at ? "line-through" : undefined}>
                    {f.note}
                  </Text>
                  <Text fontSize="xs" color="fg.muted">
                    {fmtDateTime(f.due_at)}
                    {f.enquiry?.reference ? ` · ${f.enquiry.reference}` : ""}
                  </Text>
                </Box>
              ))}
            </Stack>
          </Panel>
        </Stack>
      </Flex>
    </>
  );
}
