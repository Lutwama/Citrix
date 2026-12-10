import { Badge, HStack, Table, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { FilterDate, FilterForm, FilterSearch, FilterSelect } from "@/components/admin/filters";
import { EmptyState, PageHeader, Pager, Panel, PriorityBadge, StatusBadge, TextLink } from "@/components/admin/ui";
import { PRIORITIES, SERVICE_NAMES, SERVICE_SLUGS, STATUSES, type ServiceSlug } from "@/lib/enquiry";
import { fmtDateTime } from "@/lib/format";
import { listEnquiries, PAGE } from "@/lib/server/admin-data";

export const metadata: Metadata = { title: "Enquiries" };

type Search = {
  q?: string;
  service?: string;
  status?: string;
  view?: string;
  priority?: string;
  from?: string;
  to?: string;
  page?: string;
};

const pick = (v: string | undefined, allowed: readonly string[]) => (v && allowed.includes(v) ? v : undefined);
const date = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const filters = {
    q: sp.q?.slice(0, 80),
    service: pick(sp.service, SERVICE_SLUGS),
    status: pick(
      sp.status,
      STATUSES.map((s) => s.value),
    ),
    view: pick(sp.view, ["pending", "open", "review"]),
    priority: pick(
      sp.priority,
      PRIORITIES.map((p) => p.value),
    ),
    from: date(sp.from),
    to: date(sp.to),
    page: Math.max(1, Number(sp.page) || 1),
  };
  const { items, total } = await listEnquiries(filters);
  const filtered = Boolean(
    filters.q || filters.service || filters.status || filters.view || filters.priority || filters.from || filters.to,
  );

  return (
    <>
      <PageHeader
        title="Enquiries"
        description={
          filters.view === "pending"
            ? "Showing pending enquiries (being reviewed, quoted or approved)."
            : filters.view === "review"
              ? "Showing enquiries from existing customers whose submitted details need checking."
              : "Every enquiry submitted on the website."
        }
      />
      <FilterForm action="/admin/enquiries" clearHref={filtered ? "/admin/enquiries" : undefined}>
        <FilterSearch defaultValue={filters.q} placeholder="Reference, name, email or business" />
        <FilterSelect
          name="service"
          label="Service"
          defaultValue={filters.service}
          options={SERVICE_SLUGS.map((s) => ({ value: s, label: SERVICE_NAMES[s] }))}
        />
        <FilterSelect name="status" label="Status" defaultValue={filters.status} options={STATUSES} />
        <FilterSelect name="priority" label="Priority" defaultValue={filters.priority} options={PRIORITIES} />
        <FilterDate name="from" label="From" defaultValue={filters.from} />
        <FilterDate name="to" label="To" defaultValue={filters.to} />
        {filters.view && <input type="hidden" name="view" value={filters.view} />}
      </FilterForm>
      <Panel p={{ base: 2, md: 4 }}>
        {items.length === 0 ? (
          <EmptyState title={filtered ? "No enquiries match these filters" : "No enquiries yet"}>
            {filtered
              ? "Try clearing a filter or searching for something shorter."
              : "Enquiries submitted on the website will appear here."}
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
                {items.map((e) => (
                  <Table.Row key={e.id}>
                    <Table.Cell whiteSpace="nowrap">
                      <TextLink href={`/admin/enquiries/${e.id}`}>{e.reference}</TextLink>
                      {e.needs_review && (
                        <Badge ml={2} colorPalette="orange" variant="subtle" size="sm">
                          Review
                        </Badge>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      <Text color="ink" fontWeight="500">
                        {e.customer_name}
                      </Text>
                      <Text fontSize="xs" color="fg.muted">
                        {e.business_name || e.customer_email}
                      </Text>
                    </Table.Cell>
                    <Table.Cell>{SERVICE_NAMES[e.service as ServiceSlug] ?? e.service}</Table.Cell>
                    <Table.Cell>
                      <HStack gap={1} flexWrap="wrap">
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
        <Pager page={filters.page} total={total} perPage={PAGE} basePath="/admin/enquiries" params={{ ...sp }} />
      </Panel>
    </>
  );
}
