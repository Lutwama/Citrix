import { deflateSync } from "node:zlib";
import { amountOnly, type Currency } from "../format";
import { HELVETICA, HELVETICA_BOLD, LOGO_JPEG } from "./pdf-assets";

// A small PDF writer for the branded quotation. It uses the standard
// Helvetica fonts built into every PDF reader, so no font files or extra
// packages are needed. Text is encoded as WinAnsi (Windows-1252).

// ---------------------------------------------------------------------------
// Low-level writer
// ---------------------------------------------------------------------------

type Font = "R" | "B";
type RGB = [number, number, number];

const CP1252: Record<string, number> = {
  "€": 128,
  "‚": 130,
  ƒ: 131,
  "„": 132,
  "…": 133,
  "†": 134,
  "‡": 135,
  ˆ: 136,
  "‰": 137,
  Š: 138,
  "‹": 139,
  Œ: 140,
  Ž: 142,
  "‘": 145,
  "’": 146,
  "“": 147,
  "”": 148,
  "•": 149,
  "–": 150,
  "—": 151,
  "˜": 152,
  "™": 153,
  š: 154,
  "›": 155,
  œ: 156,
  ž: 158,
  Ÿ: 159,
};

function encode(text: string): number[] {
  const out: number[] = [];
  for (const ch of text.normalize("NFC")) {
    const c = ch.codePointAt(0)!;
    if (c >= 32 && c < 127) out.push(c);
    else if (c >= 160 && c <= 255) out.push(c);
    else if (CP1252[ch]) out.push(CP1252[ch]);
    else if (ch === "\t") out.push(32);
    else if (c >= 32) out.push(63); // "?" for characters the font can't show
  }
  return out;
}

function width(text: string, font: Font, size: number) {
  const table = font === "B" ? HELVETICA_BOLD : HELVETICA;
  let w = 0;
  for (const b of encode(text)) w += table[b - 32] || 556;
  return (w * size) / 1000;
}

function pdfString(text: string) {
  let s = "(";
  for (const b of encode(text)) {
    if (b === 40 || b === 41 || b === 92) s += "\\" + String.fromCharCode(b);
    else if (b < 127) s += String.fromCharCode(b);
    else s += "\\" + b.toString(8).padStart(3, "0");
  }
  return s + ")";
}

const n = (v: number) => (Math.round(v * 100) / 100).toString();
const color = ([r, g, b]: RGB) => `${n(r / 255)} ${n(g / 255)} ${n(b / 255)}`;

/** Splits text into lines that fit `max` points, keeping the user's own line breaks. */
export function wrap(text: string, font: Font, size: number, max: number): string[] {
  const lines: string[] = [];
  for (const para of text.replace(/\r/g, "").split("\n")) {
    const words = para.split(/ +/);
    let line = "";
    for (let word of words) {
      // Break words too long for a line on their own.
      while (width(word, font, size) > max) {
        let i = word.length - 1;
        while (i > 1 && width(word.slice(0, i), font, size) > max) i--;
        if (line) {
          lines.push(line);
          line = "";
        }
        lines.push(word.slice(0, i));
        word = word.slice(i);
      }
      const next = line ? `${line} ${word}` : word;
      if (width(next, font, size) <= max) line = next;
      else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

class Page {
  ops: string[] = [];
  w: number;
  h: number;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
  }
  // y is measured from the TOP of the page throughout, which is easier to lay out.
  text(x: number, y: number, s: string, size: number, font: Font = "R", fill: RGB = [30, 41, 59]) {
    this.ops.push(
      `BT /F${font === "B" ? 2 : 1} ${n(size)} Tf ${color(fill)} rg ${n(x)} ${n(this.h - y)} Td ${pdfString(s)} Tj ET`,
    );
  }
  textRight(xRight: number, y: number, s: string, size: number, font: Font = "R", fill?: RGB) {
    this.text(xRight - width(s, font, size), y, s, size, font, fill);
  }
  rect(x: number, y: number, w: number, h: number, fill: RGB) {
    this.ops.push(`${color(fill)} rg ${n(x)} ${n(this.h - y - h)} ${n(w)} ${n(h)} re f`);
  }
  line(x1: number, y1: number, x2: number, y2: number, stroke: RGB, lw = 0.5) {
    this.ops.push(`${color(stroke)} RG ${n(lw)} w ${n(x1)} ${n(this.h - y1)} m ${n(x2)} ${n(this.h - y2)} l S`);
  }
  image(x: number, y: number, w: number, h: number) {
    this.ops.push(`q ${n(w)} 0 0 ${n(h)} ${n(x)} ${n(this.h - y - h)} cm /Logo Do Q`);
  }
}

function build(pages: Page[], title: string): Uint8Array {
  const chunks: Buffer[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (b: Buffer | string) => {
    const buf = typeof b === "string" ? Buffer.from(b, "latin1") : b;
    chunks.push(buf);
    length += buf.length;
  };
  const obj = (id: number, body: Buffer | string) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    push(body);
    push("\nendobj\n");
  };
  const stream = (dict: string, data: Buffer) =>
    Buffer.concat([
      Buffer.from(`<< ${dict} /Length ${data.length} >>\nstream\n`, "latin1"),
      data,
      Buffer.from("\nendstream", "latin1"),
    ]);

  // 1 catalog, 2 pages, 3-4 fonts, 5 logo, 6 info, then page + content pairs.
  const first = 7;
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${first + i * 2} 0 R`).join(" ")}] >>`);
  obj(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  obj(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const jpeg = Buffer.from(LOGO_JPEG.base64, "base64");
  obj(
    5,
    stream(
      `/Type /XObject /Subtype /Image /Width ${LOGO_JPEG.width} /Height ${LOGO_JPEG.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,
      jpeg,
    ),
  );
  obj(6, `<< /Title ${pdfString(title)} /Author (Citrix Solutions Ltd) /Producer (Citrix Solutions website) >>`);
  pages.forEach((p, i) => {
    const pageId = first + i * 2;
    obj(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(p.w)} ${n(p.h)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Logo 5 0 R >> >> /Contents ${pageId + 1} 0 R >>`,
    );
    obj(pageId + 1, stream("/Filter /FlateDecode", deflateSync(Buffer.from(p.ops.join("\n"), "latin1"))));
  });
  const xref = length;
  const count = first + pages.length * 2;
  let table = `xref\n0 ${count}\n0000000000 65535 f \n`;
  for (let i = 1; i < count; i++) table += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  push(table);
  push(`trailer\n<< /Size ${count} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Uint8Array(Buffer.concat(chunks));
}

// ---------------------------------------------------------------------------
// Quotation layout
// ---------------------------------------------------------------------------

export type QuotationPdfData = {
  number: string;
  status: "draft" | "issued" | "accepted" | "rejected";
  currency: Currency;
  title: string | null;
  issueDate: string; // already formatted
  validUntil: string; // already formatted
  enquiryReference: string | null;
  serviceName: string | null;
  customer: { name: string; business: string | null; email: string; phone: string; country: string };
  items: { description: string; quantity: number; unit_price: number; line_total: number }[];
  subtotal: number;
  discountLabel: string | null; // e.g. "Discount (10%)"
  discountAmount: number;
  total: number;
  notes: string | null;
  terms: string | null;
  company: {
    name: string;
    address: string;
    city: string;
    poBox?: string;
    phone: string;
    phoneAlt?: string;
    email: string;
    website: string;
  };
};

const BLUE: RGB = [0, 78, 155];
const CYAN: RGB = [0, 160, 210];
const INK: RGB = [30, 41, 59];
const MUTED: RGB = [100, 116, 139];
const RULE: RGB = [203, 213, 225];
const ZEBRA: RGB = [241, 246, 251];
const WHITE: RGB = [255, 255, 255];

export function renderQuotationPdf(d: QuotationPdfData): Uint8Array {
  const W = 595.28;
  const H = 841.89;
  const M = 48;
  const right = W - M;
  const bottom = H - 70; // leave room for the footer
  const pages: Page[] = [];
  let page = new Page(W, H);
  pages.push(page);
  let y = 0;

  // --- Header -------------------------------------------------------------
  page.rect(0, 0, W, 6, BLUE);
  page.rect(W * 0.62, 0, W * 0.38, 6, CYAN);
  const logoW = 165;
  const logoH = (logoW * LOGO_JPEG.height) / LOGO_JPEG.width;
  page.image(M, 34, logoW, logoH);

  page.textRight(right, 56, d.status === "draft" ? "DRAFT QUOTATION" : "QUOTATION", 22, "B", BLUE);
  const meta: [string, string][] = [
    ["Quotation no.", d.number],
    ["Date", d.issueDate],
    ["Valid until", d.validUntil],
  ];
  if (d.enquiryReference) meta.push(["Enquiry ref.", d.enquiryReference]);
  y = 76;
  for (const [label, value] of meta) {
    page.textRight(right - 98, y, label, 9, "R", MUTED);
    page.textRight(right, y, value, 9, "B", INK);
    y += 14;
  }

  y = Math.max(y, 34 + logoH) + 14;
  const contact = [
    [d.company.address, d.company.city].filter(Boolean).join(", "),
    d.company.poBox ?? "",
    [d.company.phone, d.company.phoneAlt].filter(Boolean).join("  |  "),
    [d.company.email, d.company.website].filter(Boolean).join("  |  "),
  ].filter(Boolean);
  for (const line of contact) {
    page.text(M, y, line, 8.5, "R", MUTED);
    y += 12;
  }
  y += 8;
  page.line(M, y, right, y, RULE, 0.8);
  y += 22;

  // --- Customer and project -----------------------------------------------
  const colW = (right - M - 24) / 2;
  const col2 = M + colW + 24;
  page.text(M, y, "PREPARED FOR", 8, "B", CYAN);
  page.text(col2, y, "PROJECT", 8, "B", CYAN);
  let ly = y + 16;
  let ry = y + 16;
  page.text(M, ly, d.customer.name, 11, "B", INK);
  ly += 15;
  for (const line of [d.customer.business, d.customer.email, d.customer.phone, d.customer.country]) {
    if (!line) continue;
    for (const l of wrap(line, "R", 9, colW)) {
      page.text(M, ly, l, 9, "R", INK);
      ly += 13;
    }
  }
  if (d.serviceName) {
    page.text(col2, ry, d.serviceName, 11, "B", INK);
    ry += 15;
  }
  if (d.title) {
    for (const l of wrap(d.title, "R", 9, colW).slice(0, 4)) {
      page.text(col2, ry, l, 9, "R", INK);
      ry += 13;
    }
  }
  page.text(
    col2,
    ry,
    `All amounts in ${d.currency === "UGX" ? "Uganda shillings (UGX)" : "US dollars (USD)"}`,
    9,
    "R",
    MUTED,
  );
  ry += 13;
  y = Math.max(ly, ry) + 18;

  // --- Line items -----------------------------------------------------------
  const cols = {
    no: M + 8,
    desc: M + 30,
    qtyR: M + 330,
    unitR: M + 420,
    amtR: right - 8,
  };
  const descW = cols.qtyR - 50 - cols.desc;
  const tableHeader = () => {
    page.rect(M, y, right - M, 22, BLUE);
    page.text(cols.no, y + 14.5, "#", 8.5, "B", WHITE);
    page.text(cols.desc, y + 14.5, "Description", 8.5, "B", WHITE);
    page.textRight(cols.qtyR, y + 14.5, "Qty", 8.5, "B", WHITE);
    page.textRight(cols.unitR, y + 14.5, `Unit price`, 8.5, "B", WHITE);
    page.textRight(cols.amtR, y + 14.5, `Amount (${d.currency})`, 8.5, "B", WHITE);
    y += 22;
  };
  const newPage = () => {
    page = new Page(W, H);
    pages.push(page);
    page.rect(0, 0, W, 6, BLUE);
    page.text(M, 36, `Quotation ${d.number} (continued)`, 9, "B", MUTED);
    y = 56;
  };

  tableHeader();
  d.items.forEach((item, i) => {
    const lines = wrap(item.description, "R", 9, descW);
    const rowH = Math.max(22, lines.length * 12 + 10);
    if (y + rowH > bottom) {
      newPage();
      tableHeader();
    }
    if (i % 2 === 1) page.rect(M, y, right - M, rowH, ZEBRA);
    const base = y + 14.5;
    page.text(cols.no, base, String(i + 1), 9, "R", MUTED);
    lines.forEach((l, k) => page.text(cols.desc, base + k * 12, l, 9, "R", INK));
    const qty = Number.isInteger(item.quantity) ? String(item.quantity) : String(Number(item.quantity.toFixed(2)));
    page.textRight(cols.qtyR, base, qty, 9, "R", INK);
    page.textRight(cols.unitR, base, amountOnly(item.unit_price, d.currency), 9, "R", INK);
    page.textRight(cols.amtR, base, amountOnly(item.line_total, d.currency), 9, "B", INK);
    y += rowH;
  });
  page.line(M, y, right, y, RULE, 0.8);
  y += 14;

  // --- Totals ---------------------------------------------------------------
  const totalsH = (d.discountAmount > 0 ? 3 : 2) * 16 + 34;
  if (y + totalsH > bottom) newPage();
  const labelR = right - 130;
  page.textRight(labelR, y + 10, "Subtotal", 9.5, "R", MUTED);
  page.textRight(right - 8, y + 10, `${d.currency} ${amountOnly(d.subtotal, d.currency)}`, 9.5, "R", INK);
  y += 18;
  if (d.discountAmount > 0) {
    page.textRight(labelR, y + 10, d.discountLabel ?? "Discount", 9.5, "R", MUTED);
    page.textRight(right - 8, y + 10, `- ${d.currency} ${amountOnly(d.discountAmount, d.currency)}`, 9.5, "R", INK);
    y += 18;
  }
  y += 4;
  page.rect(labelR - 120, y, right - (labelR - 120), 30, BLUE);
  page.text(labelR - 108, y + 19.5, "TOTAL", 10, "B", WHITE);
  page.textRight(right - 8, y + 20, `${d.currency} ${amountOnly(d.total, d.currency)}`, 13, "B", WHITE);
  y += 50;

  // --- Notes and terms -----------------------------------------------------
  const block = (heading: string, body: string) => {
    const lines = wrap(body, "R", 8.5, right - M);
    if (y + 30 > bottom) newPage();
    page.text(M, y, heading, 8, "B", CYAN);
    y += 14;
    for (const l of lines) {
      if (y > bottom) newPage();
      page.text(M, y, l, 8.5, "R", INK);
      y += 11.5;
    }
    y += 14;
  };
  if (d.notes?.trim()) block("NOTES", d.notes.trim());
  if (d.terms?.trim()) block("TERMS & CONDITIONS", d.terms.trim());
  if (y + 20 > bottom) newPage();
  page.text(
    M,
    y,
    `This quotation is valid until ${d.validUntil}. Please quote ${d.number} when you reply.`,
    8.5,
    "R",
    MUTED,
  );

  // --- Footer on every page --------------------------------------------------
  pages.forEach((p, i) => {
    p.line(M, H - 46, right, H - 46, RULE, 0.6);
    p.text(M, H - 32, `${d.company.name}  |  ${d.company.phone}  |  ${d.company.email}`, 7.5, "R", MUTED);
    p.textRight(right, H - 32, `Page ${i + 1} of ${pages.length}`, 7.5, "R", MUTED);
    p.rect(0, H - 6, W, 6, BLUE);
  });

  return build(pages, `Quotation ${d.number}`);
}
