// Adds photos to a portfolio project or a product in Sanity, from files or a
// whole folder (e.g. a batch saved from WhatsApp). See docs/photos.md.
//
//   pnpm photos project <slug> <file-or-folder>... [--cover <file>] [--alt "text"]
//   pnpm photos product <slug> <file-or-folder>... [--alt "text"]
//   pnpm photos post <slug> <file> [--alt "text"]          (article cover)
//
// Needs SANITY_API_WRITE_TOKEN (Editor) in .env.local.
import { addPhotos, imageFiles, writeClient } from "./lib/photos";

const USAGE = 'Usage: pnpm photos <project|product|post> <slug> <file-or-folder>... [--cover <file>] [--alt "text"]';

async function main() {
  // `sanity exec` passes the script's own arguments after "--".
  const dashes = process.argv.indexOf("--");
  const args = process.argv.slice(dashes === -1 ? 2 : dashes + 1);
  const flag = (name: string) => {
    const i = args.indexOf(name);
    return i === -1 ? undefined : args.splice(i, 2)[1];
  };
  const coverFile = flag("--cover");
  const alt = flag("--alt");
  const [target, slug, ...inputs] = args;
  if (!["project", "product", "post"].includes(target) || !slug || !inputs.length) throw new Error(USAGE);

  const files = imageFiles(coverFile ? [coverFile, ...inputs] : inputs);
  console.log(`Uploading ${files.length} photo(s) to ${target} "${slug}"…`);
  const { title, added } = await addPhotos(
    writeClient(),
    target as "project" | "product" | "post",
    slug,
    [...new Set(files)],
    { coverFile, alt },
  );
  console.log(`Done: ${added} new photo(s) on "${title}".`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
