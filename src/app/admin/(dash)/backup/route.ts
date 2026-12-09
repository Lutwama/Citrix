import { getAdminSession } from "@/lib/server/auth";
import { backupDate, buildBackup, CSV_TABLES, readTable, toCsv, type BackupTable } from "@/lib/server/backup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Admin-only downloads: /admin/backup gives the full JSON backup,
// /admin/backup?table=enquiries gives one table as CSV.
export async function GET(req: Request) {
  if (!(await getAdminSession())) return new Response("Not found", { status: 404 });
  const table = new URL(req.url).searchParams.get("table");
  const date = backupDate(new Date().toISOString());
  const headers = (type: string, name: string) => ({
    "Content-Type": type,
    "Content-Disposition": `attachment; filename="${name}"`,
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex",
  });

  if (table) {
    if (!CSV_TABLES.some((t) => t.table === table)) return new Response("Not found", { status: 404 });
    const rows = await readTable(table as BackupTable);
    return new Response(toCsv(rows), {
      headers: headers("text/csv; charset=utf-8", `citrix-${table.replace(/_/g, "-")}-${date}.csv`),
    });
  }

  const backup = await buildBackup();
  return new Response(backup.json, {
    headers: headers("application/json; charset=utf-8", `citrix-backup-${date}.json`),
  });
}
