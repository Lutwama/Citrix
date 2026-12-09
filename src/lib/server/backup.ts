import "server-only";
import { db } from "./db";

// Copies of the enquiry database for safekeeping. The free Supabase plan keeps
// no backups, so the site makes its own: a full JSON copy (everything needed to
// restore) plus CSV files of the main tables that open in Excel or Sheets.
// Attachment files themselves stay in Supabase Storage; the backup lists them.

export const BACKUP_TABLES = [
  "customers",
  "enquiries",
  "enquiry_attachments",
  "notes",
  "follow_ups",
  "quotations",
  "quotation_items",
  "activity_log",
  "app_settings",
  "portal_accounts",
  "portal_links", // link digests only, never usable links
] as const;

export type BackupTable = (typeof BACKUP_TABLES)[number];

/** Tables offered as CSV: the ones people read. */
export const CSV_TABLES: { table: BackupTable; label: string }[] = [
  { table: "enquiries", label: "Enquiries" },
  { table: "customers", label: "Customers" },
  { table: "quotations", label: "Quotations" },
  { table: "quotation_items", label: "Quotation lines" },
  { table: "notes", label: "Notes" },
  { table: "follow_ups", label: "Follow-ups" },
];

const PAGE = 1000;

/** Every row of a table, read in pages so large tables are complete. */
export async function readTable(table: BackupTable): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data } = await db.select<Record<string, unknown>>(table, { order: "id.asc", limit: PAGE, offset });
    rows.push(...data);
    if (data.length < PAGE) break;
  }
  return rows;
}

export async function buildBackup() {
  const createdAt = new Date().toISOString();
  const tables = {} as Record<BackupTable, Record<string, unknown>[]>;
  for (const t of BACKUP_TABLES) tables[t] = await readTable(t);
  const counts = Object.fromEntries(BACKUP_TABLES.map((t) => [t, tables[t].length])) as Record<BackupTable, number>;
  const json = JSON.stringify({ app: "citrix-enquiries", version: 1, createdAt, counts, tables }, null, 2);
  return { createdAt, counts, tables, json };
}

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

/** One CSV cell. Text that a spreadsheet would run as a formula is made safe. */
export function csvCell(v: unknown): string {
  if (v === null || v === undefined) return "";
  let s = typeof v === "object" ? JSON.stringify(v) : String(v);
  // Plain numbers and phone numbers (+256 700 123456) are left alone.
  if (/^[=+\-@\t\r]/.test(s) && !/^[+-][\d\s().]*$/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Rows to CSV with a header row; starts with a BOM so Excel reads UTF-8. */
export function toCsv(rows: Record<string, unknown>[]): string {
  const columns: string[] = [];
  for (const r of rows) for (const k of Object.keys(r)) if (!columns.includes(k)) columns.push(k);
  const lines = [columns.map(csvCell).join(",")];
  for (const r of rows) lines.push(columns.map((c) => csvCell(r[c])).join(","));
  return "﻿" + lines.join("\r\n") + "\r\n";
}

/** File name date in Kampala time, e.g. 2026-12-09. */
export const backupDate = (iso: string) =>
  new Date(new Date(iso).getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10);
