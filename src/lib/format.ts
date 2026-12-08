// Display helpers shared by the dashboard and the quotation PDF.

export type Currency = "UGX" | "USD";

/** UGX has no decimals; USD shows cents. The currency code is always shown. */
export function money(amount: number, currency: Currency) {
  const digits = currency === "UGX" ? 0 : 2;
  const n = new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(
    amount,
  );
  return `${currency} ${n}`;
}

export function amountOnly(amount: number, currency: Currency) {
  const digits = currency === "UGX" ? 0 : 2;
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(
    amount,
  );
}

const TZ = "Africa/Kampala";

export const fmtDate = (iso: string | null | undefined) =>
  iso
    ? new Date(iso.length === 10 ? `${iso}T12:00:00+03:00` : iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: TZ,
      })
    : "—";

export const fmtDateTime = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: TZ,
      })
    : "—";

export const fileSize = (bytes: number) =>
  bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** Today's date in Kampala as YYYY-MM-DD. */
export const kampalaToday = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);

export const addDays = (isoDate: string, days: number) => {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** International digits for wa.me links: 07XX… becomes 2567XX…. */
export function whatsappDigits(phone: string, defaultCountry = "256") {
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("0")) return defaultCountry + d.slice(1);
  return d;
}
