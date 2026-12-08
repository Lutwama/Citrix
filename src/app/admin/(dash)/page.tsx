import { Box, HStack, SimpleGrid, Stack, Table, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { EmptyState, PageHeader, Panel, PriorityBadge, StatTile, StatusBadge, TextLink } from "@/components/admin/ui";
import { SERVICE_NAMES, type ServiceSlug } from "@/lib/enquiry";
import { fmtDateTime } from "@/lib/format";
import { getOverview, listFollowUps, recentEnquiries } from "@/lib/server/admin-data";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const [o, recent, followUps] = await Promise.all([getOverview(), recentEnquiries(8), listFollowUps("open")]);
  const due = followUps.filter((f) => new Date(f.due_at) <= new Date(Date.now() + 24 * 3600 * 1000)).slice(0, 6);

  return (
    <>
      <PageHeader title="Overview" description="Live figures from the enquiry database." />
      <SimpleGrid columns={{ base: 2, md: 3, xl: 4 }} gap={4} mb={8}>
        <StatTile label="Total enquiries" value={o.total_enquiries} href="/admin/enquiries" />
        <StatTile label="New" value={o.new} href="/admin/enquiries?status=new" tone={o.new > 0 ? "alert" : "default"} />
        <StatTile label="Pending" value={o.pending} href="/admin/enquiries?view=pending" />
        <StatTile label="In progress" value={o.in_progress} href="/admin/enquiries?status=in_progress" />
        <StatTile label="Completed" value={o.completed} href="/admin/enquiries?status=completed" />
        <StatTile label="Customers" value={o.customers} href="/admin/customers" />
        <StatTile label="Quotations issued" value={o.quotations_issued} href="/admin/quotations" />
        <StatTile
          label="Awaiting customer reply"
          value={o.quotations_awaiting}
          href="/admin/quotations?status=issued"
        />
        <StatTile
          label="Follow-ups due"
          value={o.follow_ups_due}
          href="/admin/follow-ups"
          tone={o.follow_ups_due > 0 ? "alert" : "default"}
        />
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, xl: 3 }} gap={6}>
        <Panel
          title="Latest enquiries"
          gridColumn={{ xl: "span 2" }}
          actions={<TextLink href="/admin/enquiries">View all</TextLink>}
        >
          {recent.length === 0 ? (
            <EmptyState title="No enquiries yet">
              New enquiries from the website will appear here as soon as they are submitted.
            </EmptyState>
          ) : (
            <Table.ScrollArea>
              <Table.Root size="sm" interactive>
                <Table.Header>
                  <Table.Row>
                    <Table.ColumnHeader>Reference</Table.ColumnHeader>
                    <Table.ColumnHeader>Customer</Table.ColumnHeader>
                    <Table.ColumnHeader>Service</Table.ColumnHeader>
                    <Table.ColumnHeader>Status</Table.ColumnHeader>
                    <Table.ColumnHeader>Received</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {recent.map((e) => (
                    <Table.Row key={e.id}>
                      <Table.Cell>
                        <TextLink href={`/admin/enquiries/${e.id}`}>{e.reference}</TextLink>
                      </Table.Cell>
                      <Table.Cell>{e.customer_name}</Table.Cell>
                      <Table.Cell>{SERVICE_NAMES[e.service as ServiceSlug] ?? e.service}</Table.Cell>
                      <Table.Cell>
                        <HStack gap={1}>
                          <StatusBadge status={e.status} />
                          {e.priority !== "normal" && <PriorityBadge priority={e.priority} />}
                        </HStack>
                      </Table.Cell>
                      <Table.Cell whiteSpace="nowrap">{fmtDateTime(e.created_at)}</Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            </Table.ScrollArea>
          )}
        </Panel>
        <Panel title="Follow-ups due" actions={<TextLink href="/admin/follow-ups">All</TextLink>}>
          {due.length === 0 ? (
            <EmptyState title="Nothing due">Follow-ups due today or overdue will show here.</EmptyState>
          ) : (
            <Stack gap={3}>
              {due.map((f) => (
                <Box
                  key={f.id}
                  borderLeftWidth="3px"
                  borderColor={new Date(f.due_at) < new Date() ? "orange.400" : "brand.300"}
                  ps={3}
                >
                  <Text fontWeight="600" color="ink">
                    {f.note}
                  </Text>
                  <Text fontSize="sm" color="fg.muted">
                    {fmtDateTime(f.due_at)} · {f.customer?.full_name}
                    {f.enquiry?.reference ? ` · ${f.enquiry.reference}` : ""}
                  </Text>
                </Box>
              ))}
            </Stack>
          )}
        </Panel>
      </SimpleGrid>
    </>
  );
}
