import { Badge, HStack, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/forms";
import { KeyValue, PageHeader, Panel } from "@/components/admin/ui";
import { getSettingsRow } from "@/lib/server/admin-data";
import { emailStatus } from "@/lib/server/email";

export const metadata: Metadata = { title: "Settings" };

function OnOff({ on, onLabel = "On", offLabel = "Off" }: { on: boolean; onLabel?: string; offLabel?: string }) {
  return (
    <Badge colorPalette={on ? "green" : "gray"} variant="subtle" rounded="full" px={2.5}>
      {on ? onLabel : offLabel}
    </Badge>
  );
}

export default async function SettingsPage() {
  const s = await getSettingsRow();
  return (
    <>
      <PageHeader
        title="Settings"
        description="Quotation defaults and email status. Contact details on quotations come from Site Settings in Sanity Studio."
      />
      <Stack gap={6}>
        <Panel title="Quotations">
          <SettingsForm terms={s.quote_terms} validity={s.default_validity_days} />
        </Panel>
        <Panel title="Email">
          <Stack gap={4}>
            <HStack justify="space-between">
              <Text>Email service (Resend)</Text>
              <OnOff on={emailStatus.configured} onLabel="Connected" offLabel="Not connected" />
            </HStack>
            <HStack justify="space-between">
              <Text>New enquiry alerts to the team</Text>
              <OnOff on={emailStatus.teamAlerts} />
            </HStack>
            <HStack justify="space-between">
              <Text>Emails to customers (confirmations and quotations)</Text>
              <OnOff on={emailStatus.customerEmails} />
            </HStack>
            <KeyValue label="Alerts go to">{emailStatus.teamTo.join(", ")}</KeyValue>
            <KeyValue label="Sent from">{emailStatus.from}</KeyValue>
            <Text fontSize="sm" color="fg.muted">
              These are set in the server environment, not here. Customer emails stay off until a sending domain is
              verified in Resend; see docs/phase3-setup.md. Enquiries are always saved whether or not an email is sent.
            </Text>
          </Stack>
        </Panel>
      </Stack>
    </>
  );
}
