import { ImagesIcon } from "@sanity/icons/Images";
import { defineArrayMember, defineField, defineType } from "sanity";
import { artField, artKinds } from "./art";

export const project = defineType({
  name: "project",
  title: "Portfolio project",
  type: "document",
  icon: ImagesIcon,
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", type: "slug", options: { source: "title" }, validation: (r) => r.required() }),
    defineField({
      name: "client",
      type: "string",
      description: "Only name a client who has agreed to be shown. Otherwise describe them, e.g. “Private clinic”.",
    }),
    defineField({ name: "year", type: "string" }),
    defineField({
      name: "completedAt",
      title: "Completion date",
      type: "date",
      description: "Optional. Shown as month and year, in place of Year.",
      options: { dateFormat: "MMMM YYYY" },
    }),
    defineField({ name: "industry", type: "string", description: "e.g. Banking & finance, Hospitality, NGO" }),
    defineField({ name: "location", type: "string", description: "e.g. Kampala" }),
    defineField({ name: "duration", type: "string", description: "e.g. 3 weeks" }),
    defineField({ name: "featured", type: "boolean", initialValue: false }),
    defineField({
      name: "sample",
      description: 'Placeholder project, labelled "Sample" on the site. Replace with a real project.',
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "services",
      title: "Service categories",
      description: "The first one is the project's main category. These also appear as Related services.",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "service" }] })],
      validation: (r) => r.required().min(1).unique(),
    }),
    defineField({
      name: "tags",
      type: "array",
      description: "Short keywords, e.g. Illuminated, Outdoor, School",
      of: [defineArrayMember({ type: "string" })],
      options: { layout: "tags" },
    }),
    defineField({
      name: "cover",
      type: "image",
      options: { hotspot: true },
      fields: [defineField({ name: "alt", type: "string" })],
      validation: (r) =>
        r.custom((cover, ctx) =>
          cover || (ctx.document as { art?: string })?.art ? true : "Add a cover photo or pick an illustration",
        ),
    }),
    artField("Shown instead of the cover when there's no photo"),
    defineField({ name: "excerpt", title: "Short description", type: "text", rows: 2 }),
    defineField({ name: "challenge", title: "Background & objectives", type: "text", rows: 4 }),
    defineField({ name: "solution", title: "Solutions delivered", type: "text", rows: 4 }),
    defineField({ name: "result", type: "text", rows: 4 }),
    defineField({
      name: "description",
      title: "Full project description",
      description: "Optional longer write-up, shown below the background, solution and result",
      type: "array",
      of: [defineArrayMember({ type: "block" })],
    }),
    defineField({
      name: "deliverables",
      title: "Project scope (what we delivered)",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: { layout: "tags" },
    }),
    defineField({
      name: "products",
      type: "array",
      title: "Products used",
      of: [defineArrayMember({ type: "reference", to: [{ type: "product" }] })],
    }),
    defineField({
      name: "testimonial",
      type: "object",
      fields: [
        defineField({ name: "quote", type: "text", rows: 3 }),
        defineField({ name: "name", type: "string" }),
        defineField({ name: "role", type: "string" }),
      ],
    }),
    defineField({
      name: "gallery",
      type: "array",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [defineField({ name: "alt", type: "string" })],
        }),
      ],
      options: { layout: "grid" },
    }),
    defineField({
      name: "galleryArt",
      title: "Gallery illustrations",
      description: "Shown instead of the gallery when there are no photos",
      type: "array",
      of: [defineArrayMember({ type: "string", options: { list: artKinds } })],
    }),
    defineField({ name: "seo", type: "seo" }),
  ],
  preview: { select: { title: "title", subtitle: "client", media: "cover" } },
});
