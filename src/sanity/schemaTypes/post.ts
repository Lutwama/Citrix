import { BulbOutlineIcon } from "@sanity/icons/BulbOutline";
import { CheckmarkCircleIcon } from "@sanity/icons/CheckmarkCircle";
import { DocumentTextIcon } from "@sanity/icons/DocumentText";
import { ImageIcon } from "@sanity/icons/Image";
import { defineArrayMember, defineField, defineType } from "sanity";
import { artField, artKinds } from "./art";

export const post = defineType({
  name: "post",
  title: "Blog post",
  type: "document",
  icon: DocumentTextIcon,
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", type: "slug", options: { source: "title" }, validation: (r) => r.required() }),
    defineField({ name: "excerpt", type: "text", rows: 2, validation: (r) => r.required().max(200) }),
    defineField({ name: "publishedAt", type: "datetime", initialValue: () => new Date().toISOString() }),
    defineField({
      name: "featured",
      type: "boolean",
      description: "Show at the top of the Insights page. If several are switched on, the newest wins.",
      initialValue: false,
    }),
    defineField({ name: "category", type: "reference", to: [{ type: "category" }] }),
    defineField({ name: "author", type: "reference", to: [{ type: "author" }] }),
    defineField({
      name: "cover",
      type: "image",
      options: { hotspot: true },
      fields: [defineField({ name: "alt", type: "string" })],
    }),
    artField("Shown instead of the cover when there's no photo"),
    defineField({
      name: "body",
      type: "array",
      of: [
        defineArrayMember({ type: "block" }),
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [defineField({ name: "alt", type: "string" })],
        }),
        defineArrayMember({
          name: "checklist",
          type: "object",
          icon: CheckmarkCircleIcon,
          fields: [
            defineField({ name: "title", type: "string" }),
            defineField({ name: "items", type: "array", of: [defineArrayMember({ type: "string" })] }),
          ],
          preview: {
            select: { title: "title" },
            prepare: ({ title }) => ({ title: title || "Checklist", subtitle: "Checklist" }),
          },
        }),
        defineArrayMember({
          name: "tip",
          type: "object",
          icon: BulbOutlineIcon,
          fields: [
            defineField({ name: "title", type: "string" }),
            defineField({ name: "text", type: "text", rows: 3, validation: (r) => r.required() }),
          ],
          preview: {
            select: { title: "title", text: "text" },
            prepare: ({ title, text }) => ({ title: title || text, subtitle: "Tip" }),
          },
        }),
        defineArrayMember({
          name: "figure",
          title: "Illustration",
          type: "object",
          icon: ImageIcon,
          fields: [
            defineField({ name: "art", type: "string", options: { list: artKinds }, validation: (r) => r.required() }),
            defineField({ name: "caption", type: "string" }),
          ],
          preview: {
            select: { title: "caption", art: "art" },
            prepare: ({ title, art }) => ({ title: title || art, subtitle: "Illustration" }),
          },
        }),
      ],
    }),
    defineField({
      name: "gallery",
      title: "Additional images",
      description: "Optional photos shown after the article. Click a photo to add its description.",
      type: "array",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [defineField({ name: "alt", title: "Description", type: "string" })],
        }),
      ],
      options: { layout: "grid" },
    }),
    defineField({
      name: "relatedPosts",
      title: "Related articles",
      description: "Up to three articles to suggest at the end. Left empty, articles from the same topic are shown.",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "post" }] })],
      validation: (r) => r.max(3).unique(),
    }),
    defineField({
      name: "readingTime",
      title: "Reading time (minutes)",
      description: "Leave empty to work it out from the article length",
      type: "number",
      validation: (r) => r.min(1).max(60).integer(),
    }),
    defineField({
      name: "products",
      title: "Related products",
      description: "The first three are promoted at the end of the article",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "product" }] })],
    }),
    defineField({ name: "seo", type: "seo" }),
  ],
  orderings: [{ title: "Newest", name: "newest", by: [{ field: "publishedAt", direction: "desc" }] }],
  preview: { select: { title: "title", subtitle: "publishedAt", media: "cover" } },
});
