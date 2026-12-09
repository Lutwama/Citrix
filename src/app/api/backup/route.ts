import { NextResponse } from "next/server";
import { BackupNotice } from "@/emails/enquiry-emails";
import { BACKUP_TABLES, backupDate, buildBackup, CSV_TABLES, toCsv } from "@/lib/server/backup";
import { isDatabaseConfigured } from "@/lib/server/db";
import { emailStatus, sendTeamAlert } from "@/lib/server/email";
import { siteUrl } from "@/lib/seo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Monthly backup, called by a Vercel cron job on the 1st of each month (see
// vercel.json). It emails a full copy of the database to the team address.
// Because the email contains customer data, it only runs when CRON_SECRET is
// set on Vercel; Vercel then sends that secret with every scheduled call.

const LIMIT = 25 * 1024 * 1024; // keep well under Resend's attachment limit

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "CRON_SECRET is not set" }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  if (!isDatabaseConfigured || !emailStatus.teamAlerts) {
    return NextResponse.json({ ok: false, error: "database or email not configured" }, { status: 503 });
  }

  try {
    const backup = await buildBackup();
    const date = backupDate(backup.createdAt);
    const files = [
      { filename: `citrix-backup-${date}.json`, content: Buffer.from(backup.json, "utf8") },
      ...CSV_TABLES.map(({ table }) => ({
        filename: `citrix-${table.replace(/_/g, "-")}-${date}.csv`,
        content: Buffer.from(toCsv(backup.tables[table]), "utf8"),
      })),
    ];
    const size = files.reduce((n, f) => n + f.content.length, 0);
    const attach = size <= LIMIT ? files : [];
    const result = await sendTeamAlert(
      `Monthly backup ${date}: Citrix enquiries database`,
      BackupNotice({
        date,
        counts: BACKUP_TABLES.filter((t) => t !== "app_settings").map((t) => [t.replace(/_/g, " "), backup.counts[t]]),
        files: attach.map((f) => f.filename),
        dashboardUrl: `${siteUrl}/admin/settings`,
        note: attach.length
          ? undefined
          : "The backup is too large to email. Download it from Settings → Backups in the dashboard.",
      }),
      undefined,
      attach,
    );
    if (!result.sent) throw new Error(result.reason);
    return NextResponse.json({ ok: true, date, counts: backup.counts, emailed: attach.length });
  } catch (e) {
    console.error("[backup]", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
