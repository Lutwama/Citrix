# Managing Insights and Portfolio content

Everything below is done in Sanity Studio at **https://citrix-eight.vercel.app/studio**.
Nothing appears on the website until you click **Publish**. To take something
down, open it and choose **Unpublish** from the menu next to Publish; it stays
in the Studio as a draft. **Delete** removes it completely.

Changes show on the site within a minute if the Sanity webhook is set up
(see README), otherwise within an hour.

## Insights articles (Studio → Blog post)

| Field | What it's for |
|---|---|
| Title, Slug | Click **Generate** next to Slug after typing the title. Don't change the slug after publishing: it's the web address. |
| Excerpt | One or two sentences shown on cards and in Google (max 200 characters). |
| Published at | Articles are listed newest first. |
| Featured | Switch on to show the article at the top of the Insights page. |
| Category | The topic. Topics are managed under **Category** (title, description, order). |
| Author | Who wrote it. Authors have a name, role, short bio and photo. |
| Cover | The main image, used on cards, at the top of the article and when shared on social media. Landscape works best. Without one, the illustration you pick under **Illustration** is shown. |
| Body | The article. Use **H2** headings for sections (they build the contents list), plus Checklist, Tip and image blocks. |
| Additional images | Optional photos shown after the article. |
| Related articles | Up to three to suggest at the end. Left empty, articles from the same topic are suggested. |
| Reading time | Leave empty to calculate it from the length. |
| Related products | Product pages promoted at the end. |
| SEO | Optional title (max 70 characters) and description (max 160) for Google. Without them, the title and excerpt are used. |

Visitors can search articles on the Insights page by any word in the title,
excerpt, topic or text.

## Portfolio projects (Studio → Portfolio project)

| Field | What it's for |
|---|---|
| Title, Slug | As for articles. |
| Client | **Only name a client who has agreed.** Otherwise describe them, e.g. "Private clinic". |
| Year / Completion date | Completion date is shown as month and year when filled in. |
| Industry, Location, Duration | Shown as facts at the top of the project page. |
| Featured | Featured projects come first in lists, and the first one is the case study on the Portfolio page. |
| Sample | Marks a demonstration project with a "Sample" badge and note. **Untick it only for real Citrix work.** |
| Service categories | The first is the main category used for filtering. All of them appear as Related services. |
| Tags | Short keywords shown on the project page. |
| Cover, Gallery | The main photo and the project gallery (drag many at once; drag to reorder; click a photo to add its description). |
| Illustration, Gallery illustrations | Drawings shown only when there are no photos. |
| Short description | Shown on cards and in Google. |
| Background & objectives, Solutions delivered, Result | The three-part story on the project page. |
| Full project description | Optional longer write-up. |
| Project scope | The list under "What we delivered". |
| Products used, Testimonial | Optional. Only add a testimonial with the client's permission. |

### Replacing a sample with real work

1. Open the sample project, or create a new project for the real job.
2. Replace the text with the real story and drop real photos onto **Cover** and **Gallery**.
3. Untick **Sample** and click **Publish**. Delete samples you no longer need.

Bulk photo uploads from a folder: see [photos.md](photos.md).
