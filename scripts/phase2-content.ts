// Phase 2 content for Insights and Portfolio, copied from src/content into
// Sanity so it can be edited in the Studio.
//
//   pnpm phase2:content            # dry run: prints what would change
//   pnpm phase2:content --apply    # writes the changes
//
// Needs SANITY_API_WRITE_TOKEN (Editor) and NEXT_PUBLIC_SANITY_PROJECT_ID in
// .env.local.
//
// What it does:
// - Insights topics: renames the six existing categories to their new titles,
//   adds descriptions, and creates Photography, IT and Business Growth.
// - Author: fills in the Citrix Team role and bio if they are empty.
// - Articles: creates the new articles that aren't in Sanity yet (existing
//   articles are never changed), and gives the articles listed in COVERS a
//   cover photo from build/stock/ if they don't have one.
// - Portfolio: creates the demonstration projects listed in SAMPLES, marked
//   Sample, so every service category has at least two entries.
import fs from "node:fs";
import path from "node:path";
import { createClient } from "next-sanity";
import { author, categories, posts, projects } from "../src/content/fallback";
import type { ArticleBlock } from "../src/lib/types";

process.loadEnvFile(".env.local");

const apply = process.argv.includes("--apply");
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

// Demonstration projects to add, so each service has at least two entries.
const SAMPLES = [
  "real-estate-website",
  "safari-lodge-rebrand",
  "innovation-hub-social-kit",
  "corporate-photo-library",
  "product-launch-video",
  "office-network-setup",
  "computer-lab-maintenance",
];

// Licensed Pexels photos (see docs/photo-credits.md) for articles that only
// have a drawing. Files are read from build/stock/.
const COVERS: Record<string, { file: string; alt: string }> = {
  "social-media-design-guide": { file: "phone-social-post.jpg", alt: "Hands posting a product photo to social media on a phone" },
  "website-payments-mobile-money": { file: "phone-tap-to-pay.jpg", alt: "Customer paying by tapping a phone on a card machine" },
  "mobile-speed-ugandan-websites": { file: "professional-on-phone.jpg", alt: "Woman browsing a website on her phone" },
  "prepare-before-building-website": { file: "website-wireframe-sketch.jpg", alt: "Website wireframe sketched in a notebook beside a phone" },
};

const ref = (_ref: string, i = 0) => ({ _key: `r${i}`, _type: "reference", _ref });

// Article blocks → Portable Text, matching the custom types in schemaTypes/post.ts.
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

const clean = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== ""));

async function main() {
  type Doc = { _id: string; _type: string; slug?: string; hasCover?: boolean; role?: string; bio?: string };
  const existing = await client.fetch<Doc[]>(
    `*[_type in ["category", "post", "project", "service", "product", "author"] && !(_id in path("drafts.**"))]{
      _id, _type, "slug": slug.current, "hasCover": defined(cover.asset), role, bio
    }`,
  );
  const find = (type: string, slug: string) => existing.find((d) => d._type === type && d.slug === slug);
  const tx = client.transaction();
  const plan: string[] = [];

  // Insights topics
  categories.forEach((c, i) => {
    const current = find("category", c.slug);
    const fields = clean({ title: c.title, description: c.description, order: i + 1 });
    if (current) {
      tx.patch(current._id, (p) => p.set(fields));
      plan.push(`update  topic ${c.slug} → "${c.title}"`);
    } else {
      tx.createIfNotExists({ _id: `category-${c.slug}`, _type: "category", slug: { _type: "slug", current: c.slug }, ...fields });
      plan.push(`create  topic ${c.slug} → "${c.title}"`);
    }
  });
  const categoryId = (slug: string) => find("category", slug)?._id ?? `category-${slug}`;

  // Author
  const authorDoc = existing.find((d) => d._type === "author" && d._id === "author-citrix-team");
  const authorId = authorDoc?._id ?? "author-citrix-team";
  if (!authorDoc) {
    tx.createIfNotExists({ _id: authorId, _type: "author", ...author });
    plan.push(`create  author "${author.name}"`);
  } else if (!authorDoc.role || !authorDoc.bio) {
    tx.patch(authorId, (p) => p.setIfMissing({ role: author.role, bio: author.bio }));
    plan.push(`update  author "${author.name}" → role and bio (only where empty)`);
  }

  // New articles
  for (const p of posts) {
    if (find("post", p.slug)) continue;
    const productRefs = (p.products ?? []).map((s) => find("product", s)?._id).filter((id): id is string => !!id);
    tx.createIfNotExists({
      _id: `post-${p.slug}`,
      _type: "post",
      title: p.title,
      slug: { _type: "slug", current: p.slug },
      excerpt: p.excerpt,
      publishedAt: new Date(p.publishedAt).toISOString(),
      ...(p.category ? { category: { _type: "reference", _ref: categoryId(p.category.slug) } } : {}),
      author: { _type: "reference", _ref: authorId },
      ...(p.art ? { art: p.art } : {}),
      body: toBody(p.content ?? []),
      products: productRefs.map((id, i) => ref(id, i)),
    });
    plan.push(`create  article ${p.slug} (${p.category?.title})`);
  }

  // Covers for articles that only have a drawing
  for (const [slug, { file, alt }] of Object.entries(COVERS)) {
    const post = find("post", slug);
    if (!post || post.hasCover) continue;
    const filePath = path.join("build", "stock", file);
    if (!fs.existsSync(filePath)) {
      plan.push(`skip    cover for ${slug}: ${filePath} not found`);
      continue;
    }
    plan.push(`upload  cover for ${slug} ← ${file}`);
    if (apply) {
      const asset = await client.assets.upload("image", fs.createReadStream(filePath), { filename: file });
      tx.patch(post._id, (p) => p.set({ cover: { _type: "image", alt, asset: { _type: "reference", _ref: asset._id } } }));
    }
  }

  // Demonstration projects
  for (const slug of SAMPLES) {
    if (find("project", slug)) continue;
    const p = projects.find((x) => x.slug === slug);
    if (!p) throw new Error(`No sample project "${slug}" in src/content/fallback.ts`);
    const serviceRefs = p.services.map((s) => find("service", s.slug)?._id).filter((id): id is string => !!id);
    if (!serviceRefs.length) throw new Error(`No service in Sanity for sample "${slug}"`);
    const productRefs = p.products.map((s) => find("product", s)?._id).filter((id): id is string => !!id);
    tx.createIfNotExists({
      _id: `project-${slug}`,
      _type: "project",
      ...clean({
        title: p.title,
        client: p.client,
        year: p.year,
        industry: p.industry,
        location: p.location,
        duration: p.duration,
        art: p.art,
        excerpt: p.excerpt,
        challenge: p.challenge,
        solution: p.solution,
        result: p.result,
      }),
      slug: { _type: "slug", current: slug },
      sample: true,
      featured: false,
      services: serviceRefs.map((id, i) => ref(id, i)),
      tags: p.tags ?? [],
      deliverables: p.deliverables,
      galleryArt: p.galleryArt ?? [],
      products: productRefs.map((id, i) => ref(id, i)),
    });
    plan.push(`create  sample project ${slug} (${p.services.map((s) => s.title).join(", ")})`);
  }

  console.log(plan.join("\n") || "Nothing to do: Sanity is already up to date.");
  if (!apply) {
    console.log("\nDry run only. Re-run with --apply to write these changes.");
    return;
  }
  await tx.commit();
  console.log("\nDone. Pages refresh through the /api/revalidate webhook, or within an hour.");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
