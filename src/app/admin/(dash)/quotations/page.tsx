import { Table, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { FilterForm, FilterSearch, FilterSelect } from "@/components/admin/filters";
import { EmptyState, PageHeader, Pager, Panel, QuoteStatusBadge, TextLink } from "@/components/admin/ui";
import { fmtDate, money } from "@/lib/format";
import { listQuotations, PAGE } from "@/lib/server/admin-data";

export const metadata: Metadata = { title: "Quotations" };

const QUOTE_STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "issued", label: "Issued (awaiting reply)" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
];
const CURRENCIES = [
  { value: "UGX", label: "UGX" },
  { value: "USD", label: "USD" },
];

export default async function QuotationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; currency?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const status = QUOTE_STATUSES.some((s) => s.value === sp.status) ? sp.status : undefined;
  const currency = sp.currency === "UGX" || sp.currency === "USD" ? sp.currency : undefined;
  const q = sp.q?.slice(0, 40);
  const page = Math.max(1, Number(sp.page) || 1);
  const { items, total } = await listQuotations({ q, status, currency, page });
  const filtered = Boolean(q || status || currency);

  return (
    <>
      <PageHeader
        title="Quotations"
        description="Create a quotation from an enquiry. Totals are shown in the quotation's own currency and never converted."
      />
      <FilterForm action="/admin/quotations" clearHref={filtered ? "/admin/quotations" : undefined}>
        <FilterSearch defaultValue={q} placeholder="Quotation number, e.g. QT-2026-0004" />
        <FilterSelect name="status" label="Status" defaultValue={status} options={QUOTE_STATUSES} />
        <FilterSelect name="currency" label="Currency" defaultValue={currency} options={CURRENCIES} />
      </FilterForm>
      <Panel p={{ base: 2, md: 4 }}>
        {items.length === 0 ? (
          <EmptyState title={filtered ? "No quotations match these filters" : "No quotations yet"}>
            {filtered ? "Try clearing a filter." : "Open an enquiry and choose “Create quotation”."}
          </EmptyState>
        ) : (
          <Table.ScrollArea>
            <Table.Root size="sm" interactive>
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>Number</Table.ColumnHeader>
                  <Table.ColumnHeader>Customer</Table.ColumnHeader>
                  <Table.ColumnHeader>Enquiry</Table.ColumnHeader>
                  <Table.ColumnHeader>Status</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Total</Table.ColumnHeader>
                  <Table.ColumnHeader>Valid until</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {items.map((x) => (
                  <Table.Row key={x.id}>
                    <Table.Cell whiteSpace="nowrap">
                      <TextLink href={`/admin/quotations/${x.id}`}>{x.number}</TextLink>
                    </Table.Cell>
                    <Table.Cell>
                      <Text>{x.customer?.full_name}</Text>
                      {x.customer?.business_name && (
                        <Text fontSize="xs" color="fg.muted">
                          {x.customer.business_name}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      {x.enquiry_id && x.enquiry?.reference ? (
                        <TextLink href={`/admin/enquiries/${x.enquiry_id}`}>{x.enquiry.reference}</TextLink>
                      ) : (
                        "—"
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      <QuoteStatusBadge status={x.status} />
                    </Table.Cell>
                    <Table.Cell textAlign="end" whiteSpace="nowrap" fontWeight="600">
                      {money(x.total, x.currency)}
                    </Table.Cell>
                    <Table.Cell whiteSpace="nowrap">{fmtDate(x.valid_until)}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        )}
        <Pager page={page} total={total} perPage={PAGE} basePath="/admin/quotations" params={{ ...sp }} />
      </Panel>
    </>
  );
}
