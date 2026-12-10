import { Button } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import {
  PortalEmpty,
  PortalPageHeader,
  PortalPager,
  RequestList,
  Section,
} from "@/components/portal/dashboard";
import { listMyRequests, PORTAL_PAGE } from "@/lib/server/portal-data";

export const metadata: Metadata = { title: "My requests" };
export const dynamic = "force-dynamic";

export default async function MyRequests({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: raw } = await searchParams;
  const { items, total, page } = await listMyRequests(raw);

  return (
    <>
      <PortalPageHeader
        title="My requests"
        description="Every request you have sent us, newest first."
        actions={
          <Button asChild rounded="full" colorPalette="brand" size="sm">
            <NextLink href="/contact">New request</NextLink>
          </Button>
        }
      />
      <Section>
        {items.length ? (
          <>
            <RequestList items={items} />
            <PortalPager page={page} total={total} perPage={PORTAL_PAGE} basePath="/portal/requests" />
          </>
        ) : (
          <PortalEmpty
            title={page > 1 ? "No more requests" : "No requests yet"}
            action={
              page > 1 ? (
                <Button asChild rounded="full" variant="outline">
                  <NextLink href="/portal/requests">Back to the first page</NextLink>
                </Button>
              ) : (
                <Button asChild rounded="full" colorPalette="brand">
                  <NextLink href="/contact">Request a quote</NextLink>
                </Button>
              )
            }
          >
            {page > 1
              ? undefined
              : "When you send us a request using the email address on this account, it will appear here. A new request can take a short while to show while our team checks it."}
          </PortalEmpty>
        )}
      </Section>
    </>
  );
}
