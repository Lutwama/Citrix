import { Box, Button, Flex, HStack, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import { ArrowLeft, Download, FilePlus2, Mail, Paperclip, Phone } from "lucide-react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import { z } from "zod";
import { completeFollowUpAction } from "@/app/admin/actions";
import { EnquiryStatusForm, FollowUpForm, NoteForm, ReviewEnquiryForm } from "@/components/admin/forms";
import {
  describeActivity,
  EmptyState,
  KeyValue,
  PageHeader,
  Panel,
  PriorityBadge,
  QuoteStatusBadge,
  StatusBadge,
  TextLink,
} from "@/components/admin/ui";
import { CHANNELS, describeDetails, SERVICE_NAMES, type ServiceSlug } from "@/lib/enquiry";
import { addDays, fileSize, fmtDate, fmtDateTime, isDue, kampalaToday, money, whatsappDigits } from "@/lib/format";
import { getEnquiry } from "@/lib/server/admin-data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return { title: "Enquiry" };
  const found = await getEnquiry(id).catch(() => null);
  return { title: found ? found.enquiry.reference : "Enquiry" };
}

export default async function EnquiryPage({ params }: Props) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const found = await getEnquiry(id);
  if (!found) notFound();
  const { enquiry: e, attachments, notes, followUps, activity, quotations } = found;
  const c = e.customer;
  const serviceName = SERVICE_NAMES[e.service as ServiceSlug] ?? e.service;
  const details = describeDetails(e.service, e.details ?? {});
  const channel = CHANNELS.find((x) => x.value === c.preferred_channel)?.label ?? c.preferred_channel;
  const waText = `Hello ${c.full_name.split(" ")[0]}, this is Citrix Solutions about your enquiry ${e.reference} (${serviceName}).`;
  const waHref = `https://wa.me/${whatsappDigits(c.phone)}?text=${encodeURIComponent(waText)}`;
  const openFollowUps = followUps.filter((f) => !f.done_at);
  const doneFollowUps = followUps.filter((f) => f.done_at);

  return (
    <>
      <Box mb={3}>
        <TextLink href="/admin/enquiries">
          <HStack as="span" gap={1} display="inline-flex">
            <ArrowLeft size={14} /> Enquiries
          </HStack>
        </TextLink>
      </Box>
      <PageHeader
        title={e.reference}
        description={`${serviceName} · received ${fmtDateTime(e.created_at)}`}
        actions={
          <>
            <Button asChild colorPalette="brand" size="sm">
              <NextLink href={`/admin/quotations/new?enquiry=${e.id}`}>
                <FilePlus2 size={16} /> Create quotation
              </NextLink>
            </Button>
            <Button asChild size="sm" bg="#25D366" color="white" _hover={{ bg: "#1EBE5A" }}>
              <a href={waHref} target="_blank" rel="noopener noreferrer">
                <FaWhatsapp /> WhatsApp
              </a>
            </Button>
          </>
        }
      />
      <HStack gap={2} mb={6} mt={-3}>
        <StatusBadge status={e.status} />
        <PriorityBadge priority={e.priority} />
      </HStack>

      <Flex gap={6} direction={{ base: "column", xl: "row" }} align="flex-start">
        <Stack gap={6} flex="1" minW={0} w="full">
          {e.needs_review && (
            <Panel title="Needs review">
              <Stack gap={4}>
                <Text fontSize="sm" color="orange.800">
                  {e.review_reason ??
                    "This enquiry came from an existing customer. Check the details before changing their profile."}
                </Text>
                <Text fontSize="sm" color="fg.muted">
                  Public enquiries never change a customer&apos;s saved profile. Compare the details below and choose
                  what to keep.
                </Text>
                <SimpleGrid columns={{ base: 1, md: 3 }} gap={3} fontSize="sm">
                  <Text fontWeight="600" color="fg.muted">
                    Detail
                  </Text>
                  <Text fontWeight="600" color="fg.muted">
                    Submitted with this enquiry
                  </Text>
                  <Text fontWeight="600" color="fg.muted">
                    Customer profile now
                  </Text>
                  {(
                    [
                      ["Name", e.customer_name, c.full_name],
                      ["Business", e.business_name ?? "—", c.business_name ?? "—"],
                      ["Phone", e.customer_phone ?? "—", c.phone],
                      ["Country", e.customer_country ?? "—", c.country],
                      [
                        "Prefers",
                        CHANNELS.find((x) => x.value === e.customer_preferred_channel)?.label ?? "—",
                        channel,
                      ],
                    ] as const
                  ).map(([label, submitted, current]) => (
                    <Fragment key={label}>
                      <Text color="fg.muted">{label}</Text>
                      <Text fontWeight={submitted !== current ? "700" : "400"} color="ink">
                        {submitted}
                      </Text>
                      <Text color="ink">{current}</Text>
                    </Fragment>
                  ))}
                </SimpleGrid>
                <ReviewEnquiryForm id={e.id} canApply={Boolean(e.customer_phone)} />
              </Stack>
            </Panel>
          )}
          <Panel title="Request">
            <Stack gap={5}>
              <KeyValue label="Project description">{e.description}</KeyValue>
              {details.length > 0 && (
                <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                  {details.map((d) => (
                    <KeyValue key={d.label} label={d.label}>
                      {d.value}
                    </KeyValue>
                  ))}
                </SimpleGrid>
              )}
              <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                <KeyValue label="Budget">{e.budget}</KeyValue>
                <KeyValue label="Preferred completion">{e.preferred_date ? fmtDate(e.preferred_date) : ""}</KeyValue>
              </SimpleGrid>
            </Stack>
          </Panel>

          <Panel title={`Attachments (${attachments.length})`}>
            {attachments.length === 0 ? (
              <Text color="fg.muted" fontSize="sm">
                No files were attached.
              </Text>
            ) : (
              <Stack gap={2}>
                {attachments.map((a) => (
                  <Flex key={a.id} align="center" gap={3} p={3} rounded="lg" bg="surface.mist">
                    <Paperclip size={16} />
                    <Box flex="1" minW={0}>
                      <Text fontWeight="500" color="ink" truncate>
                        {a.original_name}
                      </Text>
                      <Text fontSize="xs" color="fg.muted">
                        {a.mime_type} · {fileSize(a.size_bytes)}
                      </Text>
                    </Box>
                    <Button asChild size="xs" variant="outline" colorPalette="brand">
                      <a href={`/admin/attachments/${a.id}`}>
                        <Download size={14} /> Download
                      </a>
                    </Button>
                  </Flex>
                ))}
                <Text fontSize="xs" color="fg.muted">
                  Files are private. Each download link works for 60 seconds and only after signing in.
                </Text>
              </Stack>
            )}
          </Panel>

          <Panel title="Quotations" actions={<TextLink href={`/admin/quotations/new?enquiry=${e.id}`}>New</TextLink>}>
            {quotations.length === 0 ? (
              <Text color="fg.muted" fontSize="sm">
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
                    <Text fontWeight="600" color="ink">
                      {money(q.total, q.currency)}
                    </Text>
                  </Flex>
                ))}
              </Stack>
            )}
          </Panel>

          <Panel title="Private notes">
            <NoteForm enquiryId={e.id} />
            <Stack gap={3} mt={notes.length ? 5 : 0}>
              {notes.map((n) => (
                <Box key={n.id} borderLeftWidth="3px" borderColor="brand.300" ps={3}>
                  <Text color="ink" whiteSpace="pre-wrap">
                    {n.body}
                  </Text>
                  <Text fontSize="xs" color="fg.muted" mt={1}>
                    {fmtDateTime(n.created_at)}
                  </Text>
                </Box>
              ))}
            </Stack>
          </Panel>

          <Panel title="History">
            {activity.length === 0 ? (
              <EmptyState title="No activity recorded" />
            ) : (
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
            )}
          </Panel>
        </Stack>

        <Stack gap={6} w={{ base: "full", xl: "340px" }} flexShrink={0}>
          <Panel title="Status">
            <EnquiryStatusForm id={e.id} status={e.status} priority={e.priority} />
          </Panel>

          <Panel title="Customer" actions={<TextLink href={`/admin/customers/${c.id}`}>Profile</TextLink>}>
            <Stack gap={3}>
              <Box>
                <Text fontWeight="700" color="ink">
                  {c.full_name}
                </Text>
                {c.business_name && <Text color="fg.muted">{c.business_name}</Text>}
              </Box>
              <HStack gap={2} fontSize="sm">
                <Mail size={14} />
                <TextLink
                  href={`mailto:${c.email}?subject=${encodeURIComponent(`Your enquiry ${e.reference}`)}`}
                  external
                >
                  {c.email}
                </TextLink>
              </HStack>
              <HStack gap={2} fontSize="sm">
                <Phone size={14} />
                <TextLink href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} external>
                  {c.phone}
                </TextLink>
              </HStack>
              <SimpleGrid columns={2} gap={3}>
                <KeyValue label="Country">{c.country}</KeyValue>
                <KeyValue label="Prefers">{channel}</KeyValue>
              </SimpleGrid>
            </Stack>
          </Panel>

          <Panel title="Follow-ups">
            <FollowUpForm enquiryId={e.id} customerId={c.id} defaultDate={addDays(kampalaToday(), 2)} />
            {openFollowUps.length > 0 && (
              <Stack gap={3} mt={5}>
                {openFollowUps.map((f) => (
                  <Flex key={f.id} gap={3} align="flex-start" justify="space-between">
                    <Box>
                      <Text color="ink" fontWeight="500">
                        {f.note}
                      </Text>
                      <Text fontSize="xs" color={isDue(f.due_at) ? "orange.600" : "fg.muted"}>
                        Due {fmtDateTime(f.due_at)}
                      </Text>
                    </Box>
                    <form action={completeFollowUpAction}>
                      <input type="hidden" name="id" value={f.id} />
                      <Button type="submit" size="xs" variant="outline" colorPalette="green">
                        Done
                      </Button>
                    </form>
                  </Flex>
                ))}
              </Stack>
            )}
            {doneFollowUps.length > 0 && (
              <Text fontSize="xs" color="fg.muted" mt={4}>
                {doneFollowUps.length} completed follow-up{doneFollowUps.length === 1 ? "" : "s"}
              </Text>
            )}
          </Panel>
        </Stack>
      </Flex>
    </>
  );
}
