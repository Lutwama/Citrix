// Shared by scripts/photos.ts and one-off imports: uploads image files to
// Sanity and attaches them to a portfolio project (cover + gallery), a product
// (photos) or an Insights article (cover).
import fs from "node:fs";
import path from "node:path";
import { createClient, type SanityClient } from "next-sanity";

export const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif|tiff?)$/i;

export function writeClient(): SanityClient {
  process.loadEnvFile(".env.local");
  const { NEXT_PUBLIC_SANITY_PROJECT_ID: projectId, SANITY_API_WRITE_TOKEN: token } = process.env;
  if (!projectId || !token) {
    throw new Error("Set NEXT_PUBLIC_SANITY_PROJECT_ID and SANITY_API_WRITE_TOKEN in .env.local");
  }
  return createClient({
    projectId,
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production",
    apiVersion: "2025-10-01",
    token,
    useCdn: false,
  });
}

// Expands folders to the images inside them, sorted by name.
export function imageFiles(inputs: string[]): string[] {
  return inputs.flatMap((input) => {
    if (!fs.existsSync(input)) throw new Error(`Not found: ${input}`);
    if (fs.statSync(input).isDirectory()) {
      return fs
        .readdirSync(input)
        .filter((f) => IMAGE_EXT.test(f))
        .sort()
        .map((f) => path.join(input, f));
    }
    if (!IMAGE_EXT.test(input)) throw new Error(`Not an image: ${input}`);
    return [input];
  });
}

type Target = "project" | "product" | "post";
const GALLERY = { project: "gallery", product: "images", post: null } as const;
type ImageRef = { _key?: string; asset?: { _ref: string } };

/**
 * Uploads `files` and appends them to the document's gallery (project) or
 * photos (product). Photos already on the document are skipped, so running it
 * twice is harmless. A project without a cover gets the first photo as cover,
 * or `coverFile` when given. A post takes exactly one photo, which replaces its
 * cover.
 */
export async function addPhotos(
  client: SanityClient,
  target: Target,
  slug: string,
  files: string[],
  { coverFile, alt }: { coverFile?: string; alt?: string } = {},
) {
  if (target === "post" && files.length !== 1) throw new Error("An article takes one cover photo.");
  const doc = await client.fetch<{
    _id: string;
    title: string;
    cover?: ImageRef;
    photos?: ImageRef[];
    draft: boolean;
  } | null>(
    `*[_type == $target && slug.current == $slug && !(_id in path("drafts.**"))][0]{
      _id, title, cover,
      "photos": ${GALLERY[target] ?? "[]"},
      "draft": defined(*[_id == "drafts." + ^._id][0])
    }`,
    { target, slug },
  );
  if (!doc) throw new Error(`No published ${target} with slug "${slug}". Create and publish it in /studio first.`);
  if (doc.draft) {
    console.warn(
      `  ! "${doc.title}" has unpublished Studio changes; publish or discard them, or they will hide these photos.`,
    );
  }

  const have = new Set([doc.cover, ...(doc.photos ?? [])].map((p) => p?.asset?._ref).filter(Boolean));
  const uploaded: { file: string; ref: string }[] = [];
  for (const file of files) {
    // Sanity stores each distinct image once, so re-uploading returns the same asset.
    const asset = await client.assets.upload("image", fs.createReadStream(file), { filename: path.basename(file) });
    uploaded.push({ file, ref: asset._id });
    console.log(`  ${have.has(asset._id) ? "=" : "+"} ${path.basename(file)}`);
  }

  const image = (ref: string, i: number) => ({
    _type: "image",
    _key: `${ref.slice(-12)}${i}`,
    asset: { _type: "reference", _ref: ref },
    ...(alt ? { alt } : {}),
  });
  const coverRef = coverFile ? uploaded.find((u) => path.resolve(u.file) === path.resolve(coverFile))?.ref : undefined;
  const fresh = uploaded.filter((u) => !have.has(u.ref) && u.ref !== coverRef);

  const patch = client.patch(doc._id);
  const coverTo =
    target === "post"
      ? uploaded[0].ref
      : target === "project" && (coverRef ?? (!doc.cover?.asset ? fresh.shift()?.ref : undefined));
  if (coverTo)
    patch.set({ cover: { _type: "image", asset: { _type: "reference", _ref: coverTo }, alt: alt ?? doc.title } });
  const field = GALLERY[target];
  if (field && fresh.length)
    patch.setIfMissing({ [field]: [] }).append(
      field,
      fresh.map((u, i) => image(u.ref, i)),
    );
  await patch.commit();
  return { title: doc.title, added: field ? fresh.length : coverTo !== doc.cover?.asset?._ref ? 1 : 0 };
}
