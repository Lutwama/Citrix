// Copies the built-in content (src/content) into Sanity so it can be edited in
// /studio: site settings, services, products, projects, insights articles and
// their categories.
//
//   pnpm import:content
//
// Needs SANITY_API_WRITE_TOKEN (Editor) in .env.local. It never overwrites:
// missing documents are created, and existing ones only get fields they don't
// have yet, so re-running keeps every edit made in the Studio. Documents are
// matched by slug, so ones created by hand in the Studio are reused.
import { createClient } from "next-sanity";
import { categories, posts, projects, services, settings } from "../src/content/fallback";
import { products } from "../src/content/products";
import type { ArticleBlock } from "../src/lib/types";

process.loadEnvFile(".env.local");

const { NEXT_PUBLIC_SANITY_PROJECT_ID: projectId, SANITY_API_WRITE_TOKEN: token } = process.env;
if (!projectId || !token) {
  console.error("Set NEXT_PUBLIC_SANITY_PROJECT_ID and SANITY_API_WRITE_TOKEN in .env.local");
  process.exit(1);
}

const client = createClient({
  projectId,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production",
  apiVersion: "2025-10-01",
  token,
  useCdn: false,
});

type Doc = { _id: string; _type: string; [field: string]: unknown };

// Sanity needs a unique _key on every object in an array.
const keyed = <T extends object>(items: T[]) => items.map((item, i) => ({ _key: `k${i}`, ...item }));
const slug = (current: string) => ({ _type: "slug", current });
const refs = (ids: string[]) => ids.map((id, i) => ({ _key: `r${i}`, _type: "reference", _ref: id }));

// Article blocks → Portable Text, using the custom types in schemaTypes/post.ts.
function toBody(blocks: ArticleBlock[]) {
  let n = 0;
  const key = () => `b${n++}`;
  const block = (text: string, extra: object = {}) => ({
    _type: "block",
    _key: key(),
    style: "normal",
    markDefs: [],
    children: [{ _type: "span", _key: key(), text, marks: [] }],
    ...extra,
  });
  return blocks.flatMap((b): object[] => {
    switch (b.type) {
      case "h2":
        return [block(b.text, { style: "h2" })];
      case "p":
        return [block(b.text)];
      case "list":
        return b.items.map((item) => block(item, { listItem: b.ordered ? "number" : "bullet", level: 1 }));
      case "checklist":
        return [{ _type: "checklist", _key: key(), title: b.title, items: b.items }];
      case "tip":
        return [{ _type: "tip", _key: key(), title: b.title, text: b.text }];
      case "figure":
        return [{ _type: "figure", _key: key(), art: b.art, caption: b.caption }];
    }
  });
}

async function main() {
  const existing = await client.fetch<{ _id: string; _type: string; slug?: string }[]>(
    `*[_type in ["siteSettings", "service", "product", "project", "post", "category", "author"] && !(_id in path("drafts.**"))]{ _id, _type, "slug": slug.current }`,
  );
  const ids = new Map(existing.map((d) => [`${d._type}:${d.slug}`, d._id]));
  const id = (type: string, s: string) => ids.get(`${type}:${s}`) ?? `${type}-${s}`;

  const authorId = "author-citrix-team";
  // Projects are listed newest first; stagger creation times to keep the current order.
  const start = Date.now();

  const docs: Doc[] = [
    { _id: "siteSettings", _type: "siteSettings", ...settings, socials: keyed(settings.socials), stats: keyed(settings.stats) },
    ...services.map((s, i) => ({
      _id: id("service", s.slug),
      _type: "service",
      title: s.title,
      slug: slug(s.slug),
      icon: s.icon,
      order: i + 1,
      summary: s.summary,
      headline: s.headline,
      intro: s.intro,
      deliverables: s.deliverables,
      process: keyed(s.process),
      faqs: keyed(s.faqs),
    })),
    ...products.map((p, i) => ({
      _id: id("product", p.slug),
      _type: "product",
      title: p.title,
      slug: slug(p.slug),
      service: { _type: "reference", _ref: id("service", p.service) },
      order: i + 1,
      summary: p.summary,
      description: p.description,
      ...(p.priceFrom != null ? { priceFrom: p.priceFrom } : {}),
      priceUnit: p.priceUnit,
      turnaround: p.turnaround,
      minOrder: p.minOrder,
      includes: p.includes,
      options: keyed(p.options),
      idealFor: p.idealFor,
      faqs: keyed(p.faqs),
    })),
    ...projects.map((p, i) => ({
      _id: id("project", p.slug),
      _type: "project",
      _createdAt: new Date(start - i * 60_000).toISOString(),
      title: p.title,
      slug: slug(p.slug),
      client: p.client,
      year: p.year,
      industry: p.industry,
      location: p.location,
      duration: p.duration,
      featured: false,
      sample: p.sample ?? false,
      art: p.art,
      galleryArt: p.galleryArt,
      services: refs(p.services.map((s) => id("service", s.slug))),
      excerpt: p.excerpt,
      challenge: p.challenge,
      solution: p.solution,
      result: p.result,
      deliverables: p.deliverables,
      products: refs(p.products.map((s) => id("product", s))),
      ...(p.testimonial ? { testimonial: p.testimonial } : {}),
    })),
    ...categories.map((c, i) => ({
      _id: id("category", c.slug),
      _type: "category",
      title: c.title,
      slug: slug(c.slug),
      order: i + 1,
    })),
    { _id: authorId, _type: "author", name: "Citrix Team" },
    ...posts.map((p) => ({
      _id: id("post", p.slug),
      _type: "post",
      title: p.title,
      slug: slug(p.slug),
      excerpt: p.excerpt,
      publishedAt: new Date(p.publishedAt).toISOString(),
      category: p.category ? { _type: "reference", _ref: id("category", p.category.slug) } : undefined,
      author: { _type: "reference", _ref: authorId },
      art: p.art,
      body: toBody(p.content ?? []),
      products: refs((p.products ?? []).map((s) => id("product", s))),
    })),
  ];

  // References must point at real documents, or the whole transaction fails.
  const known = new Set(docs.map((d) => d._id));
  const missing = JSON.stringify(docs).match(/"_ref":"[^"]+"/g)?.map((r) => r.slice(8, -1)).filter((r) => !known.has(r));
  if (missing?.length) throw new Error(`Unknown references: ${[...new Set(missing)].join(", ")}`);

  const tx = client.transaction();
  for (const { _id, _type, _createdAt, ...fields } of docs) {
    const clean = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined && v !== null));
    tx.createIfNotExists({ _id, _type, ...(_createdAt ? { _createdAt } : {}) });
    tx.patch(_id, (patch) => patch.setIfMissing(clean));
  }
  await tx.commit();

  const created = docs.filter((d) => !existing.some((e) => e._id === d._id)).length;
  console.log(`Done: ${docs.length} documents (${created} new, the rest only had missing fields filled in).`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
