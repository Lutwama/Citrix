# Adding photos to the website

Photos live in Sanity, not in this repository. Once a photo is uploaded and the
document is published, the site picks it up by itself and serves it resized and
compressed for every screen. You don't need a developer or a redeploy. With the
Sanity webhook set up, changes show within a minute; without it, within an hour.

## Where photos appear

| In the Studio | Field | Shown on the site |
|---|---|---|
| **Portfolio project** | Cover | Portfolio cards, the home page and the top of the project page |
| **Portfolio project** | Gallery | The project page, with a full-screen viewer |
| **Product** | Photos | The first photo is on the product card; all of them are under "Recent work" on the product page |
| **Blog post** | Cover | Insights cards and the top of the article |
| **Team member** | Photo | The About page |

## Option 1: in the Studio (for one job at a time)

1. Open **https://citrix-eight.vercel.app/studio** and sign in.
2. **New job:** go to *Portfolio project* → **+** (Create). Fill in the title, client
   and services, then click **Generate** next to Slug.
   **Existing job:** open it from the list.
3. Drag the best photo onto **Cover**.
4. Drag the rest onto **Gallery**. You can drop many files at once, and drag
   them to change the order.
5. Click a photo to fill in **Description** (what it shows, e.g. "Illuminated
   price pylon at night"). Screen readers and Google use it.
6. Click **Publish**. Nothing shows on the site until you publish.

For products it's the same: open the product and drop photos onto **Photos**.
The first photo is the one on the product card. For an Insights article, open
the *Blog post* and drop one photo onto **Cover**. Articles without a cover show
a drawing instead.

## Option 2: a whole folder at once (for developers)

Handy for a batch saved from WhatsApp. The project or product must already exist
and be published in the Studio (find its slug there).

```bash
pnpm photos project fuel-station-pylons "path/to/folder"
pnpm photos project fuel-station-pylons photo1.jpg photo2.jpg --cover photo1.jpg
pnpm photos product pylon-totem-signs "path/to/folder"
pnpm photos post shop-signs-buyers-guide photo.jpg --alt "Illuminated 3D sign"
```

- For an Insights article (`post`), give one photo: it replaces the cover.
- Photos are added to the end of the gallery. Ones already there are skipped,
  so running it twice is safe.
- A project without a cover gets the first photo, or the one given with `--cover`.
- `--alt "text"` sets the same description on every photo in that run.
- Needs `SANITY_API_WRITE_TOKEN` (Editor) in `.env.local`. Create one in
  sanity.io/manage → API → Tokens, and delete it when the batch is done.

## Photo tips

- **Send as a document or "HD" in WhatsApp.** Normal WhatsApp photos are
  compressed to about 1280px wide, which is fine for galleries but soft as a
  full-width cover.
- **Landscape works best for covers.** Cards crop to 4:3 and the project header
  is wide. Use the **crop/hotspot** tool on a photo in the Studio to keep the
  important part in frame.
- **Leave out** screenshots, blurry or sideways shots, and photos of people who
  haven't agreed to be shown.
- **Real work replaces samples.** Projects marked *Sample* are placeholders.
  Delete them once you have real work for that kind of job.
