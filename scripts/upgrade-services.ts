// One-time update that brings the Sanity dataset in line with the eight
// service categories defined in src/content/fallback.ts.
//
//   pnpm upgrade:services            # dry run: prints what would change
//   pnpm upgrade:services --apply    # writes the changes
//
// Needs SANITY_API_WRITE_TOKEN (Editor) and NEXT_PUBLIC_SANITY_PROJECT_ID in
// .env.local.
//
// What it changes:
// - Services that are missing (Photography, Videography & Media Production and
//   IT Solutions & Technical Support) are created with their full content.
// - The existing services get the new category title, summary, service list
//   and display order. Their headline, intro, process, FAQs, photos and any
//   SEO text already written in the Studio are kept; SEO is only filled in
//   where it is empty.
// - Site settings get the new company description, and the services stat is
//   relabelled "Integrated service categories" with the real count.
//
// It never touches business hours, contact details, projects, products or posts.
import { createClient } from "next-sanity";
import { services, settings } from "../src/content/fallback";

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

const keyed = <T extends object>(items: T[]) => items.map((item, i) => ({ _key: `k${i}`, ...item }));

type ExistingService = { _id: string; slug: string; seo?: { title?: string; description?: string } | null };
type Stat = { _key?: string; value: string; label: string };

async function main() {
  const existing = await client.fetch<ExistingService[]>(
    `*[_type == "service" && !(_id in path("drafts.**"))]{ _id, "slug": slug.current, seo }`,
  );
  const bySlug = new Map(existing.map((s) => [s.slug, s]));
  const tx = client.transaction();
  const plan: string[] = [];

  services.forEach((s, i) => {
    const order = i + 1;
    const current = bySlug.get(s.slug);
    if (!current) {
      const _id = `service-${s.slug}`;
      tx.createIfNotExists({
        _id,
        _type: "service",
        title: s.title,
        slug: { _type: "slug", current: s.slug },
        icon: s.icon,
        order,
        summary: s.summary,
        headline: s.headline,
        intro: s.intro,
        deliverables: s.deliverables,
        process: keyed(s.process),
        faqs: keyed(s.faqs),
        ...(s.seo ? { seo: { _type: "seo", ...s.seo } } : {}),
      });
      plan.push(`create  ${s.slug} — "${s.title}" (order ${order})`);
      return;
    }
    tx.patch(current._id, (p) => {
      let patch = p.set({ title: s.title, summary: s.summary, deliverables: s.deliverables, order });
      if (s.seo && !current.seo?.title && !current.seo?.description) patch = patch.set({ seo: { _type: "seo", ...s.seo } });
      return patch;
    });
    plan.push(`update  ${s.slug} — title "${s.title}", summary, ${s.deliverables.length} services listed, order ${order}`);
  });

  const site = await client.fetch<{ _id: string; stats?: Stat[] } | null>(
    `*[_type == "siteSettings" && !(_id in path("drafts.**"))][0]{ _id, stats }`,
  );
  if (site) {
    const stats = (site.stats ?? []).map((stat) =>
      /\bservices?\b/i.test(stat.label) ? { ...stat, value: String(services.length), label: "Integrated service categories" } : stat,
    );
    tx.patch(site._id, (p) => p.set({ description: settings.description, stats }));
    plan.push(`update  site settings — description, services stat → ${services.length} "Integrated service categories"`);
  }

  console.log(plan.join("\n"));
  if (!apply) {
    console.log("\nDry run only. Re-run with --apply to write these changes.");
    return;
  }
  await tx.commit();
  console.log("\nDone. Published pages refresh through the /api/revalidate webhook.");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
