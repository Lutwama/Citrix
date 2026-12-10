import { Badge, Button, HStack, Stack, Text, Wrap } from "@chakra-ui/react";
import { Download } from "lucide-react";
import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/forms";
import { KeyValue, PageHeader, Panel } from "@/components/admin/ui";
import { fmtDateTime } from "@/lib/format";
import { getSettingsRow, listSettingsHistory } from "@/lib/server/admin-data";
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

type Change = { from?: unknown; to?: unknown };

/** One settings change: who, when, and what it was before. */
function HistoryEntry({ at, details }: { at: string; details: Record<string, unknown> }) {
  const terms = details.quote_terms as Change | undefined;
  const validity = details.default_validity_days as Change | undefined;
  return (
    <Stack gap={1} borderTopWidth="1px" borderColor="line" pt={3}>
      <Text fontSize="sm" color="ink">
        <Text as="span" fontWeight="600">
          {fmtDateTime(at)}
        </Text>{" "}
        · {String(details.by ?? "Unknown")}
      </Text>
      {validity && (
        <Text fontSize="sm" color="fg.muted">
          Default validity: {String(validity.from)} → {String(validity.to)} days
        </Text>
      )}
      {terms && (
        <details>
          <summary style={{ cursor: "pointer", fontSize: "0.875rem" }}>Default terms changed: show previous text</summary>
          <Text fontSize="sm" color="fg.muted" whiteSpace="pre-wrap" mt={2}>
            {String(terms.from ?? "") || "(empty)"}
          </Text>
        </details>
      )}
    </Stack>
  );
}

export default async function SettingsPage() {
  const [s, history] = await Promise.all([getSettingsRow(), listSettingsHistory(10)]);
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
        <Panel title="Settings history">
          <Stack gap={3}>
            <Text fontSize="sm" color="fg.muted">
              {history[0]
                ? `Last changed by ${String(history[0].details.by ?? "unknown")} on ${fmtDateTime(history[0].created_at)}. The last 10 changes are listed.`
                : "No changes recorded yet. Changes made from this page are listed here, up to the last 10."}
            </Text>
            {history.map((h) => (
              <HistoryEntry key={h.id} at={h.created_at} details={h.details} />
            ))}
          </Stack>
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
