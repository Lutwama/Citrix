import { Box, Button, Flex, HStack, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { completeFollowUpAction } from "@/app/admin/actions";
import { EmptyState, PageHeader, Panel, TextLink } from "@/components/admin/ui";
import { fmtDateTime } from "@/lib/format";
import { listFollowUps } from "@/lib/server/admin-data";

export const metadata: Metadata = { title: "Follow-ups" };

export default async function FollowUpsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const view = (await searchParams).view === "done" ? "done" : "open";
  const items = await listFollowUps(view);
  const now = Date.now();
  const endOfToday = new Date(`${new Date(now + 3 * 3600 * 1000).toISOString().slice(0, 10)}T23:59:59+03:00`).getTime();
  const groups =
    view === "open"
      ? [
          { title: "Overdue", items: items.filter((f) => new Date(f.due_at).getTime() < now), tone: "orange.400" },
          {
            title: "Today",
            items: items.filter((f) => {
              const t = new Date(f.due_at).getTime();
              return t >= now && t <= endOfToday;
            }),
            tone: "brand.400",
          },
          { title: "Upcoming", items: items.filter((f) => new Date(f.due_at).getTime() > endOfToday), tone: "line" },
        ]
      : [{ title: "Completed", items, tone: "green.400" }];

  return (
    <>
      <PageHeader
        title="Follow-ups"
        description="Reminders you've scheduled on enquiries and customers."
        actions={
          <HStack gap={1}>
            <Button asChild size="sm" variant={view === "open" ? "solid" : "ghost"} colorPalette="brand">
              <NextLink href="/admin/follow-ups">To do</NextLink>
            </Button>
            <Button asChild size="sm" variant={view === "done" ? "solid" : "ghost"} colorPalette="brand">
              <NextLink href="/admin/follow-ups?view=done">Done</NextLink>
            </Button>
          </HStack>
        }
      />
      {items.length === 0 ? (
        <Panel>
          <EmptyState title={view === "open" ? "No follow-ups to do" : "No completed follow-ups yet"}>
            Schedule a follow-up from an enquiry or a customer profile.
          </EmptyState>
        </Panel>
      ) : (
        <Stack gap={6}>
          {groups
            .filter((g) => g.items.length)
            .map((g) => (
              <Panel key={g.title} title={`${g.title} (${g.items.length})`}>
                <Stack gap={3}>
                  {g.items.map((f) => (
                    <Flex
                      key={f.id}
                      gap={4}
                      align="center"
                      justify="space-between"
                      borderLeftWidth="3px"
                      borderColor={g.tone}
                      ps={3}
                      flexWrap="wrap"
                    >
                      <Box>
                        <Text fontWeight="600" color="ink">
                          {f.note}
                        </Text>
                        <Text fontSize="sm" color="fg.muted">
                          {view === "done" ? `Done ${fmtDateTime(f.done_at)}` : `Due ${fmtDateTime(f.due_at)}`} ·{" "}
                          <TextLink href={`/admin/customers/${f.customer_id}`}>
                            {f.customer?.full_name ?? "Customer"}
                          </TextLink>
                          {f.enquiry_id && f.enquiry?.reference && (
                            <>
                              {" · "}
                              <TextLink href={`/admin/enquiries/${f.enquiry_id}`}>{f.enquiry.reference}</TextLink>
                            </>
                          )}
                        </Text>
                      </Box>
                      {view === "open" && (
                        <form action={completeFollowUpAction}>
                          <input type="hidden" name="id" value={f.id} />
                          <Button type="submit" size="sm" variant="outline" colorPalette="green">
                            Mark done
                          </Button>
                        </form>
                      )}
                    </Flex>
                  ))}
                </Stack>
              </Panel>
            ))}
        </Stack>
      )}
    </>
  );
}
