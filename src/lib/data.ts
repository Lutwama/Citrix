import "server-only";
import { cache } from "react";
import * as fallback from "@/content/fallback";
import { products as fallbackProducts } from "@/content/products";
import { isSanityConfigured } from "@/sanity/env";
import { sanityFetch } from "@/sanity/client";
import * as q from "@/sanity/queries";
import type {
  Category,
  Paged,
  Post,
  PostSummary,
  Product,
  Project,
  ProjectSummary,
  Service,
  ServiceSummary,
  SiteSettings,
  TeamMember,
  Testimonial,
} from "./types";

export const PAGE_SIZE = 6;

// Single entry point for content. Each getter reads Sanity once that document
// type has published content and otherwise serves the placeholder content, so
// a new or partly filled dataset never blanks the site.

function page<T>(all: T[], offset: number, limit: number): Paged<T> {
  const items = all.slice(offset, offset + limit);
  const next = offset + items.length;
  return { items, total: all.length, nextOffset: next < all.length ? next : null };
}

function toPaged<T>(
  res: { items: T[]; total: number },
  offset: number,
): Paged<T> {
  const next = offset + res.items.length;
  return { ...res, nextOffset: next < res.total ? next : null };
}

const fromSanity = cache(async (type: string): Promise<boolean> => {
  if (!isSanityConfigured) return false;
  return sanityFetch<boolean>(q.hasContentQuery, { type }, [type]);
});

const summarizeProject = ({ _id, title, slug, client, year, industry, cover, art, sample, services }: Project): ProjectSummary => ({
  _id, title, slug, client, year, industry, cover, art, sample, services,
});

const summarizePost = ({ body: _b, paragraphs: _p, content: _c, products: _pr, gallery: _g, related: _r, seo: _s, ...rest }: Post): PostSummary =>
  rest;

// A stat such as "6 · Services under one roof" always shows the real number of
// service categories, so the count can't drift when services are added.
const SERVICE_COUNT_STAT = /\bservices?\b/i;

function withServiceCount(settings: SiteSettings, count: number): SiteSettings {
  return {
    ...settings,
    stats: settings.stats.map((stat) =>
      SERVICE_COUNT_STAT.test(stat.label) && /^\s*\d+\s*$/.test(stat.value)
        ? { value: String(count), label: "Integrated service categories" }
        : stat,
    ),
  };
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const services = await getServices();
  if (!isSanityConfigured) return withServiceCount(fallback.settings, services.length);
  const s = await sanityFetch<Partial<SiteSettings> | null>(q.settingsQuery, {}, ["siteSettings"]);
  // Merge so a half-filled settings document never blanks the site.
  const merged = { ...fallback.settings, ...Object.fromEntries(Object.entries(s ?? {}).filter(([, v]) => v != null && v !== "")) };
  return withServiceCount(merged, services.length);
});

// Services published in Sanity come first, in their Studio order. Any service
// defined in src/content/fallback.ts that isn't in Sanity yet is added after
// them, so a new service category goes live with the code and can be moved
// into the Studio later (scripts/upgrade-services.ts).
const missingFallbackServices = (slugs: string[]) => fallback.services.filter((s) => !slugs.includes(s.slug));

const summarizeService = ({ _id, title, slug, icon, summary }: Service): ServiceSummary => ({ _id, title, slug, icon, summary });

export const getServices = cache(async (): Promise<ServiceSummary[]> => {
  if (!(await fromSanity("service"))) return fallback.services.map(summarizeService);
  const remote = await sanityFetch<ServiceSummary[]>(q.servicesQuery, {}, ["service"]);
  return [...remote, ...missingFallbackServices(remote.map((s) => s.slug)).map(summarizeService)];
});

export const getService = cache(async (slug: string): Promise<Service | null> => {
  const local = fallback.services.find((s) => s.slug === slug) ?? null;
  if (!(await fromSanity("service"))) return local;
  const remote = await sanityFetch<Service | null>(q.serviceQuery, { slug }, ["service"]);
  return remote ?? local;
});

export const getProducts = cache(async (): Promise<Product[]> => {
  if (!(await fromSanity("product"))) return fallbackProducts;
  return sanityFetch(q.productsQuery, {}, ["product", "service"]);
});

export async function getProductsByService(service: string): Promise<Product[]> {
  return (await getProducts()).filter((p) => p.service === service);
}

export async function getProduct(service: string, slug: string): Promise<Product | null> {
  return (await getProducts()).find((p) => p.service === service && p.slug === slug) ?? null;
}

export async function getProjects({
  service = "",
  offset = 0,
  limit = PAGE_SIZE,
}: { service?: string; offset?: number; limit?: number } = {}): Promise<Paged<ProjectSummary>> {
  if (!(await fromSanity("project"))) {
    const all = fallback.projects
      .filter((p) => !service || p.services.some((s) => s.slug === service))
      .map(summarizeProject);
    return page(all, offset, limit);
  }
  const res = await sanityFetch<{ items: ProjectSummary[]; total: number }>(
    q.projectsQuery,
    { service, start: offset, end: offset + limit },
    ["project"],
  );
  return toPaged(res, offset);
}

export const getFeaturedProjects = cache(async (): Promise<ProjectSummary[]> => {
  if (!(await fromSanity("project"))) return fallback.projects.slice(0, 6).map(summarizeProject);
  return sanityFetch(q.featuredProjectsQuery, {}, ["project"]);
});

export const getProjectsByService = cache(async (service: string): Promise<ProjectSummary[]> => {
  if (!(await fromSanity("project")))
    return fallback.projects
      .filter((p) => p.services.some((s) => s.slug === service))
      .slice(0, 3)
      .map(summarizeProject);
  return sanityFetch(q.projectsByServiceQuery, { service }, ["project"]);
});

export const getProject = cache(async (slug: string): Promise<Project | null> => {
  if (!(await fromSanity("project"))) return fallback.projects.find((p) => p.slug === slug) ?? null;
  return sanityFetch(q.projectQuery, { slug }, ["project"]);
});

// Splits a search into words for GROQ's `match` (each word as a prefix).
// Punctuation is dropped so a query can't change the meaning of the filter.
function searchTerms(search: string): string[] {
  return search
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .slice(0, 6)
    .map((w) => `${w}*`);
}

function fallbackPostText(p: Post) {
  const blocks = (p.content ?? []).map((b) => ("text" in b ? b.text : "items" in b ? b.items.join(" ") : b.caption));
  return [p.title, p.excerpt, p.category?.title, ...blocks].join(" ").toLowerCase();
}

export async function getPosts({
  category = "",
  search = "",
  offset = 0,
  limit = PAGE_SIZE,
}: { category?: string; search?: string; offset?: number; limit?: number } = {}): Promise<Paged<PostSummary>> {
  const terms = searchTerms(search);
  if (!(await fromSanity("post"))) {
    const words = terms.map((t) => t.slice(0, -1));
    const all = fallback.posts
      .filter((p) => !category || p.category?.slug === category)
      .filter((p) => words.every((w) => fallbackPostText(p).includes(w)))
      .map(summarizePost);
    return page(all, offset, limit);
  }
  const res = await sanityFetch<{ items: PostSummary[]; total: number }>(
    q.postsQuery,
    { category, terms, start: offset, end: offset + limit },
    ["post"],
  );
  return toPaged(res, offset);
}

export const getPost = cache(async (slug: string): Promise<Post | null> => {
  if (!(await fromSanity("post"))) return fallback.posts.find((p) => p.slug === slug) ?? null;
  return sanityFetch(q.postQuery, { slug }, ["post"]);
});

// The article switched to Featured in the Studio, otherwise the newest one.
export const getFeaturedPost = cache(async (): Promise<PostSummary | null> => {
  if (await fromSanity("post")) {
    const picked = await sanityFetch<PostSummary | null>(q.featuredPostQuery, {}, ["post"]);
    if (picked) return picked;
  }
  return (await getPosts({ limit: 1 })).items[0] ?? null;
});

export const getCategories = cache(async (): Promise<Category[]> => {
  if (!(await fromSanity("category"))) return fallback.categories;
  return sanityFetch(q.categoriesQuery, {}, ["category"]);
});

export const getTestimonials = cache(async (): Promise<Testimonial[]> => {
  if (!(await fromSanity("testimonial"))) return fallback.testimonials;
  return sanityFetch(q.testimonialsQuery, {}, ["testimonial"]);
});

export const getTeam = cache(async (): Promise<TeamMember[]> => {
  if (!(await fromSanity("teamMember"))) return fallback.team;
  return sanityFetch(q.teamQuery, {}, ["teamMember"]);
});

export const getAllSlugs = cache(
  async (): Promise<{ services: string[]; projects: string[]; posts: string[] }> => {
    const [services, projects, posts] = await Promise.all(["service", "project", "post"].map(fromSanity));
    const remote =
      services || projects || posts
        ? await sanityFetch<{ services: string[]; projects: string[]; posts: string[] }>(
            q.slugsQuery, {}, ["service", "project", "post"],
          )
        : null;
    return {
      services: services
        ? [...remote!.services, ...missingFallbackServices(remote!.services).map((s) => s.slug)]
        : fallback.services.map((s) => s.slug),
      projects: projects ? remote!.projects : fallback.projects.map((p) => p.slug),
      posts: posts ? remote!.posts : fallback.posts.map((p) => p.slug),
    };
  },
);
