import { Badge, Button, HStack, Stack, Text, Wrap } from "@chakra-ui/react";
import { Download } from "lucide-react";
import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/forms";
import { KeyValue, PageHeader, Panel } from "@/components/admin/ui";
import { getSettingsRow } from "@/lib/server/admin-data";
import { CSV_TABLES } from "@/lib/server/backup";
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
        <Panel title="Backups">
          <Stack gap={4}>
            <HStack justify="space-between">
              <Text>Monthly backup emailed to the team (1st of each month)</Text>
              <OnOff on={Boolean(process.env.CRON_SECRET) && emailStatus.teamAlerts} />
            </HStack>
            <Text fontSize="sm" color="fg.muted">
              The free database plan keeps no backups of its own. Download a copy whenever you like and keep it
              somewhere safe, such as Google Drive. The full backup holds everything needed to restore; the CSV files
              open in Excel or Google Sheets.
            </Text>
            <HStack gap={2} flexWrap="wrap">
              <Button asChild colorPalette="brand" size="sm">
                <a href="/admin/backup">
                  <Download size={16} /> Full backup (JSON)
                </a>
              </Button>
            </HStack>
            <Wrap gap={2}>
              {CSV_TABLES.map((t) => (
                <Button key={t.table} asChild variant="outline" colorPalette="brand" size="xs">
                  <a href={`/admin/backup?table=${t.table}`}>
                    <Download size={14} /> {t.label} (CSV)
                  </a>
                </Button>
              ))}
            </Wrap>
            <Text fontSize="xs" color="fg.muted">
              Backups contain customer details. Store them privately. Customer attachments stay in Supabase Storage.
            </Text>
          </Stack>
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
