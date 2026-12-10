import { Button } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import {
  PortalEmpty,
  PortalPageHeader,
  PortalPager,
  QuotationList,
  Section,
} from "@/components/portal/dashboard";
import { listMyQuotations, PORTAL_PAGE } from "@/lib/server/portal-data";

export const metadata: Metadata = { title: "My quotations" };
export const dynamic = "force-dynamic";

export default async function MyQuotations({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: raw } = await searchParams;
  const { items, total, page } = await listMyQuotations(raw);

  return (
    <>
      <PortalPageHeader
        title="My quotations"
        description="Quotations we have issued to you. Amounts are shown in the currency of each quotation."
      />
      <Section>
        {items.length ? (
          <>
            <QuotationList items={items} />
            <PortalPager page={page} total={total} perPage={PORTAL_PAGE} basePath="/portal/quotations" />
          </>
        ) : page > 1 ? (
          <PortalEmpty
            title="No more quotations"
            action={
              <Button asChild rounded="full" variant="outline">
                <NextLink href="/portal/quotations">Back to the first page</NextLink>
              </Button>
            }
          />
        ) : (
          <PortalEmpty title="No quotations yet">
            When we issue a quotation for one of your requests, it will appear here and you can download it as a
            PDF.
          </PortalEmpty>
        )}
      </Section>
    </>
  );
}
