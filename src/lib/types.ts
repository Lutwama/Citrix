// Shapes returned by the data layer (src/lib/data.ts). GROQ projections in
// src/sanity/queries.ts are written to match these exactly, so pages don't
// care whether content came from Sanity or the local fallback.

export type SanityImage = {
  url: string;
  alt?: string;
  lqip?: string;
  width?: number;
  height?: number;
} | null;

export type PortableText = unknown[];

export type Seo = {
  title?: string;
  description?: string;
} | null;

export type SiteSettings = {
  name: string;
  tagline: string;
  description: string;
  phone: string;
  phoneAlt?: string;
  whatsapp: string; // international format, digits only e.g. 256700000000
  email: string;
  address: string;
  city: string;
  poBox?: string; // postal address, e.g. "P.O. Box 181454, Kampala, Uganda"
  mapEmbedUrl?: string;
  hours?: string;
  socials: { platform: string; url: string }[];
  stats: { value: string; label: string }[];
};

export type Faq = { question: string; answer: string };
export type ProcessStep = { title: string; description: string };

export type ServiceSummary = {
  _id: string;
  title: string;
  slug: string;
  icon: string; // lucide icon name, see src/components/ui/service-icon.tsx
  summary: string;
};

export type Service = ServiceSummary & {
  headline?: string;
  body?: PortableText;
  intro?: string;
  deliverables: string[];
  process: ProcessStep[];
  faqs: Faq[];
  heroImage: SanityImage;
  seo: Seo;
};

export type Product = {
  slug: string;
  service: string; // parent service slug
  title: string;
  summary: string;
  description: string;
  priceFrom: number | null; // UGX; null shows "Price on request"
  priceUnit: string; // e.g. "per 100 cards"
  turnaround: string;
  minOrder?: string;
  includes: string[];
  options: { label: string; values: string[] }[];
  idealFor: string[];
  faqs: Faq[];
  images?: NonNullable<SanityImage>[]; // photos from Sanity; the first is the card photo
};

// Illustration drawn when a project has no photo; see src/components/portfolio/project-art.tsx.
export type ProjectArtKind =
  | "cards"
  | "packaging"
  | "web"
  | "event"
  | "stand"
  | "signage"
  | "social"
  | "campaign"
  | "pylon"
  | "lightbox"
  | "plaque"
  | "camera"
  | "network";

export type ProjectSummary = {
  _id: string;
  title: string;
  slug: string;
  client?: string;
  year?: string;
  industry?: string;
  cover: SanityImage;
  art?: ProjectArtKind;
  sample?: boolean; // placeholder content, labelled on the site until replaced
  services: { title: string; slug: string }[];
  tags?: string[];
};

export type Project = ProjectSummary & {
  excerpt?: string;
  location?: string;
  duration?: string;
  challenge?: string;
  solution?: string;
  result?: string;
  deliverables: string[];
  products: string[]; // product slugs
  testimonial?: { quote: string; name: string; role?: string } | null;
  gallery: NonNullable<SanityImage>[];
  galleryArt?: ProjectArtKind[];
  completedAt?: string; // ISO date, e.g. 2026-10-15
  description?: PortableText; // full project write-up (Sanity only)
  seo: Seo;
};

export type PostSummary = {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  publishedAt: string;
  cover: SanityImage;
  art?: ProjectArtKind; // illustration shown when there's no cover photo
  category?: { title: string; slug: string } | null;
  author?: Author | null;
  readingMinutes?: number;
};

export type Author = { name: string; role?: string; bio?: string; photo?: SanityImage };

// Structured article content for the local fallback (Sanity posts use `body`).
export type ArticleBlock =
  | { type: "h2"; text: string }
  | { type: "p"; text: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "checklist"; title?: string; items: string[] }
  | { type: "tip"; title?: string; text: string }
  | { type: "figure"; art: ProjectArtKind; caption: string };

export type Post = PostSummary & {
  body?: PortableText;
  paragraphs?: string[]; // fallback content only
  content?: ArticleBlock[]; // fallback content only
  products?: string[]; // product slugs promoted at the end of the article
  gallery?: NonNullable<SanityImage>[]; // extra photos shown after the article
  related?: PostSummary[]; // articles picked in the Studio, shown before automatic ones
  seo: Seo;
};

export type Category = { title: string; slug: string; description?: string };

export type Testimonial = {
  _id: string;
  quote: string;
  name: string;
  role?: string;
  company?: string;
};

export type TeamMember = {
  _id: string;
  name: string;
  role: string;
  photo: SanityImage;
};

export type Paged<T> = { items: T[]; total: number; nextOffset: number | null };
