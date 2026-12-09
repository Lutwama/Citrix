import { Box, Flex, SimpleGrid, Stack, Table, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { FilterDate, FilterForm, FilterSelect } from "@/components/admin/filters";
import { EmptyState, PageHeader, Panel, StatTile } from "@/components/admin/ui";
import { SERVICE_NAMES, SERVICE_SLUGS, STATUSES, type ServiceSlug } from "@/lib/enquiry";
import { kampalaToday, money } from "@/lib/format";
import { getFollowUpStats, getReport } from "@/lib/server/admin-data";

export const metadata: Metadata = { title: "Reports" };

const isDate = (v?: string) => Boolean(v && /^\d{4}-\d{2}-\d{2}$/.test(v));

/** A labelled horizontal bar; the number is always printed, so colour isn't needed to read it. */
function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length)
    return (
      <Text color="fg.muted" fontSize="sm">
        No enquiries in this period.
      </Text>
    );
  return (
    <Stack gap={2.5}>
      {rows.map((r) => (
        <Box key={r.label}>
          <Flex justify="space-between" fontSize="sm" mb={1}>
            <Text color="ink">{r.label}</Text>
            <Text fontWeight="700" color="ink">
              {r.value}
            </Text>
          </Flex>
          <Box h="8px" bg="surface.mist" rounded="full" overflow="hidden">
            <Box h="full" w={`${(r.value / max) * 100}%`} bg="brand.blue" rounded="full" />
          </Box>
        </Box>
      ))}
    </Stack>
  );
}

const monthLabel = (ym: string) =>
  new Date(`${ym}-15T12:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; service?: string }>;
}) {
  const sp = await searchParams;
  const today = kampalaToday();
  const from = isDate(sp.from) ? sp.from! : `${today.slice(0, 4)}-01-01`;
  const to = isDate(sp.to) ? sp.to! : today;
  const service = SERVICE_SLUGS.includes(sp.service as ServiceSlug) ? (sp.service as ServiceSlug) : null;
  const [r, fu] = await Promise.all([getReport(from, to, service), getFollowUpStats(from, to)]);

  const byService = SERVICE_SLUGS.map((s) => ({ label: SERVICE_NAMES[s], value: Number(r.by_service[s] ?? 0) }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
  const byStatus = STATUSES.map((s) => ({ label: s.label, value: Number(r.by_status[s.value] ?? 0) })).filter(
    (x) => x.value > 0,
  );
  const byMonth = r.by_month.map((m) => ({ label: monthLabel(m.month), value: Number(m.count) }));
  const rate = r.total ? Math.round((r.completed / r.total) * 100) : 0;

  return (
    <>
      <PageHeader
        title="Reports"
        description="Enquiries are counted by the date received (Kampala time). Quotation values are reported separately for each currency and never added together."
      />
      <FilterForm action="/admin/reports">
        <FilterDate name="from" label="From" defaultValue={from} />
        <FilterDate name="to" label="To" defaultValue={to} />
        <FilterSelect
          name="service"
          label="Service"
          defaultValue={service ?? undefined}
          options={SERVICE_SLUGS.map((s) => ({ value: s, label: SERVICE_NAMES[s] }))}
          allLabel="All services"
        />
      </FilterForm>

      <SimpleGrid columns={{ base: 2, md: 3, xl: 5 }} gap={4} mb={6}>
        <StatTile label="Enquiries" value={r.total} />
        <StatTile label="Completed" value={r.completed} />
        <StatTile label="Completion rate" value={`${rate}%`} />
        <StatTile label="New customers" value={r.new_customers} />
        <StatTile label="Returning customers" value={r.returning_customers} />
      </SimpleGrid>

      <Panel title="Quotations issued in this period" mb={6}>
        {r.quotations.length === 0 ? (
          <EmptyState title="No quotations were issued in this period" />
        ) : (
          <Table.ScrollArea>
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>Currency</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Issued</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Accepted</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Rejected</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Acceptance rate</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Value issued</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Value accepted</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {r.quotations.map((q) => (
                  <Table.Row key={q.currency}>
                    <Table.Cell fontWeight="700">{q.currency}</Table.Cell>
                    <Table.Cell textAlign="end">{q.issued}</Table.Cell>
                    <Table.Cell textAlign="end">{q.accepted}</Table.Cell>
                    <Table.Cell textAlign="end">{q.rejected}</Table.Cell>
                    <Table.Cell textAlign="end">
                      {q.issued ? `${Math.round((q.accepted / q.issued) * 100)}%` : "—"}
                    </Table.Cell>
                    <Table.Cell textAlign="end" whiteSpace="nowrap">
                      {money(Number(q.issued_value), q.currency)}
                    </Table.Cell>
                    <Table.Cell textAlign="end" whiteSpace="nowrap" fontWeight="600">
                      {money(Number(q.accepted_value), q.currency)}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        )}
      </Panel>

      <Panel title="Follow-ups" mb={6}>
        <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
          <StatTile label="Scheduled in this period" value={fu.scheduled} />
          <StatTile label="Completed in this period" value={fu.completed} />
          <StatTile label="Open now" value={fu.open} href="/admin/follow-ups" />
          <StatTile
            label="Overdue now"
            value={fu.overdue}
            href="/admin/follow-ups"
            tone={fu.overdue > 0 ? "alert" : "default"}
          />
        </SimpleGrid>
        <Text fontSize="xs" color="fg.muted" mt={3}>
          Acceptance rate = accepted ÷ issued, for quotations issued in this period. Quotations still awaiting a reply
          count as not accepted yet.
        </Text>
      </Panel>

      <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6}>
        <Panel title="Enquiries by service">
          <Bars rows={byService} />
        </Panel>
        <Panel title="Enquiries by status">
          <Bars rows={byStatus} />
        </Panel>
        <Panel title="Enquiries by month" gridColumn={{ lg: "span 2" }}>
          <Bars rows={byMonth} />
        </Panel>
      </SimpleGrid>
    </>
  );
}
