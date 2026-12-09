import { Table, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { FilterForm, FilterSearch } from "@/components/admin/filters";
import { EmptyState, PageHeader, Pager, Panel, TextLink } from "@/components/admin/ui";
import { CHANNELS } from "@/lib/enquiry";
import { fmtDate } from "@/lib/format";
import { listCustomers, PAGE } from "@/lib/server/admin-data";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = sp.q?.slice(0, 80);
  const { items, total } = await listCustomers({ q, page });

  return (
    <>
      <PageHeader
        title="Customers"
        description="Created automatically from website enquiries. Returning customers are matched by email."
      />
      <FilterForm action="/admin/customers" clearHref={q ? "/admin/customers" : undefined}>
        <FilterSearch defaultValue={q} placeholder="Name, email, phone or business" />
      </FilterForm>
      <Panel p={{ base: 2, md: 4 }}>
        {items.length === 0 ? (
          <EmptyState title={q ? "No customers match that search" : "No customers yet"}>
            {q ? "Try a shorter search." : "A customer record is created when someone submits their first enquiry."}
          </EmptyState>
        ) : (
          <Table.ScrollArea>
            <Table.Root size="sm" interactive>
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>Name</Table.ColumnHeader>
                  <Table.ColumnHeader>Contact</Table.ColumnHeader>
                  <Table.ColumnHeader>Country</Table.ColumnHeader>
                  <Table.ColumnHeader>Prefers</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Enquiries</Table.ColumnHeader>
                  <Table.ColumnHeader>Since</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {items.map((c) => (
                  <Table.Row key={c.id}>
                    <Table.Cell>
                      <TextLink href={`/admin/customers/${c.id}`}>{c.full_name}</TextLink>
                      {c.business_name && (
                        <Text fontSize="xs" color="fg.muted">
                          {c.business_name}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      <Text>{c.email}</Text>
                      <Text fontSize="xs" color="fg.muted">
                        {c.phone}
                      </Text>
                    </Table.Cell>
                    <Table.Cell>{c.country}</Table.Cell>
                    <Table.Cell>
                      {CHANNELS.find((x) => x.value === c.preferred_channel)?.label ?? c.preferred_channel}
                    </Table.Cell>
                    <Table.Cell textAlign="end">{c.enquiry_count}</Table.Cell>
                    <Table.Cell whiteSpace="nowrap">{fmtDate(c.created_at)}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        )}
        <Pager page={page} total={total} perPage={PAGE} basePath="/admin/customers" params={{ ...sp }} />
      </Panel>
    </>
  );
}
