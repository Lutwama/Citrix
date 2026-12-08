import { z } from "zod";

// One definition of the enquiry form, shared by the public form, the API that
// validates submissions and the admin dashboard that displays them.

export const SERVICE_SLUGS = [
  "print",
  "graphic-design",
  "branding",
  "fabrication",
  "web-design",
  "event-management",
  "media-production",
  "it-solutions",
] as const;
export type ServiceSlug = (typeof SERVICE_SLUGS)[number];

// Used where the site's Sanity titles aren't loaded (emails, PDFs, admin lists).
export const SERVICE_NAMES: Record<ServiceSlug, string> = {
  print: "Printing Services",
  "graphic-design": "Graphic Design",
  branding: "Branding & Corporate Identity",
  fabrication: "Signage & Fabrication",
  "web-design": "Web Design & Digital Solutions",
  "event-management": "Event Management",
  "media-production": "Photography & Media Production",
  "it-solutions": "IT Solutions & Technical Support",
};

export const STATUSES = [
  { value: "new", label: "New" },
  { value: "under_review", label: "Under Review" },
  { value: "awaiting_info", label: "Awaiting Customer Information" },
  { value: "quotation_prepared", label: "Quotation Prepared" },
  { value: "quotation_sent", label: "Quotation Sent" },
  { value: "approved", label: "Approved" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "declined", label: "Declined" },
  { value: "cancelled", label: "Cancelled" },
] as const;
export type EnquiryStatus = (typeof STATUSES)[number]["value"];
export const statusLabel = (s: string) => STATUSES.find((x) => x.value === s)?.label ?? s;

export const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
] as const;

export const CHANNELS = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "phone", label: "Phone call" },
  { value: "email", label: "Email" },
] as const;

export const COUNTRIES = [
  "Uganda",
  "Kenya",
  "Tanzania",
  "Rwanda",
  "South Sudan",
  "DR Congo",
  "Burundi",
  "Other",
] as const;

export const BUDGET_RANGES = [
  "Under UGX 500,000",
  "UGX 500,000 – 2M",
  "UGX 2M – 5M",
  "UGX 5M – 15M",
  "Above UGX 15M",
  "Not sure yet",
] as const;

// ---------------------------------------------------------------------------
// Service-specific questions
// ---------------------------------------------------------------------------

export type DetailField = {
  name: string;
  label: string;
  type: "text" | "textarea" | "select" | "checkboxes" | "number" | "date" | "url";
  options?: readonly string[];
  placeholder?: string;
  help?: string;
  required?: boolean;
};

export const SERVICE_FIELDS: Record<ServiceSlug, DetailField[]> = {
  print: [
    {
      name: "product_type",
      label: "What do you need printed?",
      type: "select",
      required: true,
      options: [
        "Business cards",
        "Flyers & brochures",
        "Posters",
        "Banners & pull-ups",
        "Stickers & labels",
        "Corporate stationery",
        "Large-format printing",
        "Other",
      ],
    },
    { name: "quantity", label: "Quantity", type: "text", required: true, placeholder: "e.g. 500" },
    { name: "dimensions", label: "Size / dimensions", type: "text", placeholder: "e.g. A5, 85 × 55 mm, 2 × 1 m" },
    { name: "material", label: "Material or paper", type: "text", placeholder: "e.g. 300gsm card, vinyl, not sure" },
    {
      name: "finishing",
      label: "Finishing",
      type: "checkboxes",
      options: ["Lamination", "Spot UV", "Rounded corners", "Folding", "Binding", "Eyelets", "Not sure"],
    },
  ],
  "graphic-design": [
    {
      name: "design_type",
      label: "Type of design",
      type: "select",
      required: true,
      options: [
        "Logo",
        "Poster or flyer",
        "Social media graphics",
        "Brochure",
        "Company profile",
        "Presentation",
        "Other",
      ],
    },
    { name: "dimensions", label: "Size / format", type: "text", placeholder: "e.g. A4, 1080 × 1080 px" },
    {
      name: "creative_brief",
      label: "Key message and style",
      type: "textarea",
      placeholder: "What should it say, who is it for, and what style do you like?",
    },
    {
      name: "references",
      label: "Examples you like",
      type: "textarea",
      placeholder: "Links or descriptions of designs you like (you can also attach files below)",
    },
  ],
  branding: [
    {
      name: "identity_requirements",
      label: "What do you need?",
      type: "checkboxes",
      required: true,
      options: [
        "New brand identity",
        "Rebrand or refresh",
        "Brand guidelines",
        "Stationery",
        "Uniform branding",
        "Promotional merchandise",
        "Corporate gifts",
      ],
    },
    {
      name: "has_logo",
      label: "Do you have a logo?",
      type: "select",
      options: ["Yes, keep it", "Yes, but it needs work", "No, we need one"],
    },
    { name: "stationery", label: "Stationery items", type: "text", placeholder: "e.g. business cards, letterheads" },
    {
      name: "guidelines",
      label: "Brand guidelines",
      type: "select",
      options: ["We have guidelines", "We need guidelines", "Not sure"],
    },
  ],
  fabrication: [
    {
      name: "signage_type",
      label: "Type of signage",
      type: "select",
      required: true,
      options: [
        "3D lettering",
        "Illuminated sign",
        "Light box",
        "Pylon sign",
        "Billboard",
        "Shopfront signage",
        "Vehicle branding",
        "Wayfinding signage",
        "Other",
      ],
    },
    { name: "dimensions", label: "Approximate size", type: "text", placeholder: "e.g. 3 m × 0.8 m" },
    {
      name: "location",
      label: "Where will it go?",
      type: "text",
      required: true,
      placeholder: "Area, building or town",
    },
    {
      name: "material",
      label: "Preferred material",
      type: "text",
      placeholder: "e.g. stainless steel, acrylic, not sure",
    },
    {
      name: "installation",
      label: "Installation",
      type: "select",
      options: ["Supply and install", "Supply only", "Not sure"],
    },
  ],
  "web-design": [
    {
      name: "website_type",
      label: "Type of website",
      type: "select",
      required: true,
      options: [
        "Business website",
        "E-commerce / online shop",
        "Landing page",
        "Redesign of an existing site",
        "Other",
      ],
    },
    {
      name: "features",
      label: "Features you need",
      type: "checkboxes",
      options: [
        "Contact forms",
        "Online payments / mobile money",
        "Blog or news",
        "Bookings",
        "Product catalogue",
        "WhatsApp chat",
        "Business email",
        "Domain and hosting",
      ],
    },
    { name: "pages", label: "Approximate number of pages", type: "number", placeholder: "e.g. 6" },
    { name: "existing_url", label: "Existing website (if any)", type: "url", placeholder: "https://" },
  ],
  "event-management": [
    {
      name: "event_type",
      label: "Type of event",
      type: "select",
      required: true,
      options: [
        "Corporate conference",
        "Product launch",
        "Seminar or workshop",
        "Exhibition",
        "Brand activation",
        "Corporate event",
        "Private event",
        "Other",
      ],
    },
    { name: "venue", label: "Venue or area", type: "text", placeholder: "Venue name or town, or 'need a venue'" },
    { name: "event_date", label: "Event date", type: "date", required: true },
    { name: "attendance", label: "Expected guests", type: "number", placeholder: "e.g. 150" },
    {
      name: "requirements",
      label: "What do you need from us?",
      type: "checkboxes",
      options: [
        "Planning & coordination",
        "Venue sourcing",
        "Stage, sound & lighting",
        "Branding & backdrops",
        "Photography & video",
        "Live streaming",
        "Exhibition stand",
        "MC / host",
      ],
    },
  ],
  "media-production": [
    {
      name: "photography_type",
      label: "Type of shoot",
      type: "select",
      required: true,
      options: [
        "Corporate photography / headshots",
        "Event photography",
        "Product photography",
        "Corporate video",
        "Promotional video / advert",
        "Documentary coverage",
        "Live streaming",
        "Animation / motion graphics",
        "Other",
      ],
    },
    { name: "location", label: "Location", type: "text", placeholder: "Where will we shoot?" },
    { name: "shoot_date", label: "Date", type: "date" },
    {
      name: "duration",
      label: "How long?",
      type: "select",
      options: ["1–2 hours", "Half day", "Full day", "Several days", "Not sure"],
    },
    {
      name: "deliverables",
      label: "What do you need delivered?",
      type: "checkboxes",
      options: ["Edited photos", "Short video / social clips", "Full-length video", "Live stream", "Raw footage"],
    },
  ],
  "it-solutions": [
    {
      name: "support_type",
      label: "What do you need?",
      type: "checkboxes",
      required: true,
      options: [
        "Computer repair",
        "Maintenance",
        "Software installation",
        "Network installation or support",
        "Printer installation or support",
        "New computers or accessories",
        "Ongoing IT support",
      ],
    },
    {
      name: "equipment",
      label: "Equipment involved",
      type: "text",
      placeholder: "e.g. 3 HP laptops, 1 printer, office Wi-Fi",
    },
    {
      name: "issue",
      label: "Describe the technical issue (if any)",
      type: "textarea",
      placeholder: "What happens, and when did it start?",
    },
    {
      name: "urgency",
      label: "How urgent is it?",
      type: "select",
      required: true,
      options: ["Urgent – today", "Within 48 hours", "Within a week", "Not urgent"],
    },
  ],
};

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export const ATTACHMENT_RULES = {
  maxFiles: 3,
  maxFileBytes: 4 * 1024 * 1024,
  // Vercel limits a request to about 4.5 MB, so the whole upload stays under 4 MB.
  maxTotalBytes: 4 * 1024 * 1024,
  types: {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  } as Record<string, string>,
  accept: ".pdf,.jpg,.jpeg,.png,.webp,.docx",
};

const today = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10); // Kampala date

function detailSchema(f: DetailField) {
  const optionalText = (max: number) => z.string().trim().max(max, `Please keep this under ${max} characters`);
  let s: z.ZodType;
  switch (f.type) {
    case "select":
      s = z.enum(f.options as [string, ...string[]], { message: `Choose ${f.label.toLowerCase()}` });
      break;
    case "checkboxes":
      s = z.array(z.enum(f.options as [string, ...string[]])).max(f.options!.length);
      if (f.required) s = (s as z.ZodArray<z.ZodType>).min(1, "Choose at least one");
      break;
    case "number":
      s = z
        .string()
        .trim()
        .regex(/^\d{0,6}$/, "Enter a number");
      break;
    case "date":
      s = z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date")
        .refine((d) => d >= today(), "Choose a date from today onwards");
      break;
    case "url":
      s = z.union([z.literal(""), z.url("Enter a full web address, starting with https://").max(300)]);
      break;
    case "textarea":
      s = optionalText(2000);
      break;
    default:
      s = optionalText(300);
  }
  if (f.required) {
    if (f.type === "text" || f.type === "textarea" || f.type === "number")
      s = (s as z.ZodString).min(1, `${f.label} is required`);
    return s;
  }
  if (f.type === "checkboxes") return s.optional().default([]);
  return z
    .union([z.literal(""), s])
    .optional()
    .default("");
}

export function detailsSchema(service: ServiceSlug) {
  return z.object(Object.fromEntries(SERVICE_FIELDS[service].map((f) => [f.name, detailSchema(f)])));
}

export const enquiryBase = z.object({
  service: z.enum(SERVICE_SLUGS, { message: "Choose a service" }),
  full_name: z.string().trim().min(2, "Enter your full name").max(120),
  business_name: z.string().trim().max(160).optional().default(""),
  email: z.email("Enter a valid email address").max(254),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{9,20}$/, "Enter a valid phone number"),
  country: z.enum(COUNTRIES, { message: "Choose your country" }),
  preferred_channel: z.enum(["whatsapp", "phone", "email"], { message: "Choose how we should contact you" }),
  description: z
    .string()
    .trim()
    .min(10, "Tell us a little more (at least 10 characters)")
    .max(5000, "Please keep this under 5,000 characters"),
  budget: z
    .union([z.literal(""), z.enum(BUDGET_RANGES)])
    .optional()
    .default(""),
  preferred_date: z
    .union([
      z.literal(""),
      z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .refine((d) => d >= today(), "Choose a date from today onwards"),
    ])
    .optional()
    .default(""),
  submission_key: z.uuid(),
  // Spam traps: a hidden field people never fill, and the time the form was opened.
  website: z.string().max(0).optional().default(""),
  started_at: z.coerce.number().int().positive(),
});
export type EnquiryBase = z.infer<typeof enquiryBase>;

/** Validates a full submission; returns field errors keyed by field name. */
export function validateEnquiry(input: Record<string, unknown>) {
  const base = enquiryBase.safeParse(input);
  const service = base.success ? base.data.service : (input.service as ServiceSlug);
  const details = SERVICE_SLUGS.includes(service) ? detailsSchema(service).safeParse(input.details ?? {}) : null;
  const errors: Record<string, string> = {};
  if (!base.success) for (const i of base.error.issues) errors[String(i.path[0])] ??= i.message;
  if (details && !details.success)
    for (const i of details.error.issues) errors[`details.${String(i.path[0])}`] ??= i.message;
  if (!base.success || !details?.success) return { ok: false as const, errors };
  return { ok: true as const, data: { ...base.data, details: details.data as Record<string, string | string[]> } };
}

/** Turns stored service answers into label/value pairs for display. */
export function describeDetails(service: string, details: Record<string, unknown>) {
  const fields = SERVICE_FIELDS[service as ServiceSlug] ?? [];
  return fields
    .map((f) => {
      const v = details?.[f.name];
      const value = Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : "";
      return { label: f.label, value };
    })
    .filter((x) => x.value);
}
