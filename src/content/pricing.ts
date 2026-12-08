// Price rules for the instant estimate calculator on product pages
// (/services/<service>/<product>). A product only shows the calculator when it
// has a rule here.
//
// EDITING PRICES
// - All amounts are UGX as plain numbers: 50000, not "50,000".
// - `base` is the price of one item, or of one square metre when `area` is set.
// - Each option choice can `add` an amount to the base and/or multiply it by
//   `times` (1.3 = 30% more). The first choice is the default.
// - `discounts` take a percentage off the total from a quantity upwards.
// - `minimum` is the lowest total charged for a job.
// - Totals are rounded up to the nearest UGX 1,000.
//
// The rates below are SAMPLE figures. Replace them with real prices, then set
// PRICES_ARE_SAMPLES to false to remove the "sample prices" label.

export const PRICES_ARE_SAMPLES = true;

export type PriceChoice = { label: string; add?: number; times?: number };

export type PriceRule = {
  base: number;
  quantity: {
    label: string;
    unit: string;
    single: string;
    min: number;
    max: number;
    default: number;
    presets?: number[];
  };
  // Width × height in metres, for products priced per square metre.
  area?: { min: number; max: number; default: [number, number] };
  options: { label: string; choices: PriceChoice[] }[];
  discounts?: { from: number; percent: number }[];
  extras?: { label: string; price: number }[];
  minimum?: number;
  note?: string;
};

export const pricing: Record<string, PriceRule> = {
  "business-cards": {
    base: 500,
    quantity: {
      label: "Quantity",
      unit: "cards",
      single: "card",
      min: 100,
      max: 10000,
      default: 200,
      presets: [100, 200, 500, 1000],
    },
    options: [
      {
        label: "Card stock",
        choices: [{ label: "300gsm" }, { label: "350gsm", add: 100 }, { label: "400gsm textured", add: 300 }],
      },
      { label: "Printing", choices: [{ label: "One side" }, { label: "Both sides", times: 1.3 }] },
      {
        label: "Finish",
        choices: [
          { label: "Matt lamination" },
          { label: "Gloss lamination" },
          { label: "Soft-touch", add: 150 },
          { label: "Spot UV", add: 250 },
        ],
      },
    ],
    discounts: [
      { from: 500, percent: 10 },
      { from: 1000, percent: 20 },
    ],
    minimum: 50000,
  },
  "flyers-brochures": {
    base: 300,
    quantity: {
      label: "Quantity",
      unit: "copies",
      single: "copy",
      min: 50,
      max: 20000,
      default: 500,
      presets: [100, 250, 500, 1000, 2500],
    },
    options: [
      {
        label: "Size",
        choices: [
          { label: "A5", times: 1 },
          { label: "A6", times: 0.6 },
          { label: "DL", times: 0.8 },
          { label: "A4", times: 1.8 },
          { label: "A3", times: 3.5 },
        ],
      },
      {
        label: "Paper",
        choices: [
          { label: "130gsm gloss" },
          { label: "170gsm gloss", times: 1.2 },
          { label: "250gsm matt", times: 1.5 },
        ],
      },
      {
        label: "Fold",
        choices: [
          { label: "Flat" },
          { label: "Bi-fold", add: 50 },
          { label: "Tri-fold", add: 60 },
          { label: "Z-fold", add: 60 },
        ],
      },
    ],
    discounts: [
      { from: 1000, percent: 15 },
      { from: 2500, percent: 25 },
    ],
    minimum: 60000,
  },
  "pull-up-banners": {
    base: 180000,
    quantity: {
      label: "Quantity",
      unit: "banners",
      single: "banner",
      min: 1,
      max: 50,
      default: 1,
      presets: [1, 2, 5, 10],
    },
    options: [
      {
        label: "Size",
        choices: [
          { label: "85 × 200cm" },
          { label: "100 × 200cm", times: 1.15 },
          { label: "120 × 200cm", times: 1.35 },
        ],
      },
      {
        label: "Stand",
        choices: [{ label: "Economy" }, { label: "Premium", add: 60000 }, { label: "Double-sided", times: 1.8 }],
      },
    ],
    discounts: [
      { from: 5, percent: 5 },
      { from: 10, percent: 10 },
    ],
  },
  "banners-billboards": {
    base: 25000,
    area: { min: 0.5, max: 100, default: [3, 1] },
    quantity: { label: "Quantity", unit: "banners", single: "banner", min: 1, max: 100, default: 1 },
    options: [
      {
        label: "Material",
        choices: [{ label: "PVC flex" }, { label: "Mesh", times: 1.3 }, { label: "Self-adhesive vinyl", times: 1.4 }],
      },
      {
        label: "Finishing",
        choices: [
          { label: "Eyelets" },
          { label: "Pole pockets" },
          { label: "Wooden frame", add: 15000 },
          { label: "Metal frame", add: 35000 },
        ],
      },
    ],
    extras: [{ label: "Installation in Kampala", price: 80000 }],
    minimum: 30000,
  },
  "3d-channel-letters": {
    base: 150000,
    quantity: { label: "Number of letters", unit: "letters", single: "letter", min: 1, max: 60, default: 8 },
    options: [
      {
        label: "Letter height",
        choices: [
          { label: "300mm", times: 1 },
          { label: "200mm", times: 0.7 },
          { label: "450mm", times: 1.5 },
          { label: "600mm", times: 2.2 },
        ],
      },
      {
        label: "Lighting",
        choices: [
          { label: "Face-lit" },
          { label: "Back-lit (halo)", times: 1.15 },
          { label: "Face and side-lit", times: 1.25 },
          { label: "Unlit", times: 0.6 },
        ],
      },
      {
        label: "Material",
        choices: [
          { label: "Acrylic" },
          { label: "Painted aluminium", times: 1.1 },
          { label: "Brushed aluminium", times: 1.3 },
          { label: "Stainless steel", times: 1.6 },
          { label: "Brass", times: 2 },
        ],
      },
    ],
    extras: [
      { label: "Installation and electrical connection", price: 200000 },
      { label: "KCCA permit paperwork", price: 150000 },
    ],
    minimum: 500000,
    note: "Installation above 4 metres may need scaffolding, which we confirm after a site visit.",
  },
  "light-boxes": {
    base: 900000,
    area: { min: 0.25, max: 12, default: [1, 0.5] },
    quantity: { label: "Quantity", unit: "light boxes", single: "light box", min: 1, max: 20, default: 1 },
    options: [
      {
        label: "Face",
        choices: [
          { label: "Acrylic" },
          { label: "Backlit tension fabric", times: 1.1 },
          { label: "Flex face", times: 0.85 },
        ],
      },
      {
        label: "Shape",
        choices: [{ label: "Rectangle" }, { label: "Circle", times: 1.2 }, { label: "Custom cut to logo", times: 1.4 }],
      },
      {
        label: "Sides",
        choices: [{ label: "Single-sided (wall)" }, { label: "Double-sided (projecting)", times: 1.7 }],
      },
    ],
    extras: [{ label: "Installation and electrical connection", price: 150000 }],
    minimum: 400000,
  },
};

export type PriceSelection = {
  quantity: number;
  width?: number;
  height?: number;
  choices: number[]; // index of the chosen option per `options` entry
  extras: boolean[];
};

export type Estimate = {
  unitPrice: number;
  subtotal: number;
  discountPercent: number;
  extras: number;
  total: number;
  minimumApplied: boolean;
};

const roundUp = (n: number, to = 1000) => Math.ceil(n / to) * to;

export function estimate(rule: PriceRule, s: PriceSelection): Estimate {
  const chosen = rule.options.map((o, i) => o.choices[s.choices[i] ?? 0]);
  let unit = rule.base + chosen.reduce((sum, c) => sum + (c.add ?? 0), 0);
  unit *= chosen.reduce((product, c) => product * (c.times ?? 1), 1);
  if (rule.area) unit *= Math.max(rule.area.min, (s.width ?? 0) * (s.height ?? 0));

  const subtotal = unit * s.quantity;
  const discountPercent = Math.max(
    0,
    ...(rule.discounts ?? []).filter((d) => s.quantity >= d.from).map((d) => d.percent),
  );
  const extras = (rule.extras ?? []).reduce((sum, e, i) => sum + (s.extras[i] ? e.price : 0), 0);
  const raw = subtotal * (1 - discountPercent / 100) + extras;
  const minimumApplied = rule.minimum != null && raw < rule.minimum;

  return {
    unitPrice: Math.round(unit),
    subtotal: Math.round(subtotal),
    discountPercent,
    extras,
    total: roundUp(minimumApplied ? rule.minimum! : raw),
    minimumApplied,
  };
}

/** One-line description of the selection, used in the quote form and WhatsApp. */
export function describeSelection(title: string, rule: PriceRule, s: PriceSelection, total: number) {
  const parts = [`${s.quantity} ${rule.quantity.unit}`];
  if (rule.area) parts.push(`${s.width} × ${s.height}m`);
  rule.options.forEach((o, i) => parts.push(`${o.label}: ${o.choices[s.choices[i] ?? 0].label}`));
  (rule.extras ?? []).forEach((e, i) => s.extras[i] && parts.push(e.label));
  return `${title} — ${parts.join(", ")}. Online estimate: UGX ${total.toLocaleString("en-US")}.`;
}
