import { TagsIcon } from "@sanity/icons/Tags";
import { defineArrayMember, defineField, defineType } from "sanity";

export const product = defineType({
  name: "product",
  title: "Product",
  type: "document",
  icon: TagsIcon,
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", type: "slug", options: { source: "title" }, validation: (r) => r.required() }),
    defineField({
      name: "service",
      description: "The product page lives at /services/<service>/<slug>",
      type: "reference",
      to: [{ type: "service" }],
      validation: (r) => r.required(),
    }),
    defineField({ name: "order", type: "number", description: "Position within its service" }),
    defineField({ name: "summary", type: "text", rows: 2, validation: (r) => r.required() }),
    defineField({ name: "description", type: "text", rows: 4 }),
    defineField({
      name: "images",
      title: "Photos",
      description: "Photos of this product in real jobs. The first one is shown on product cards; drag to reorder.",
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
      name: "priceFrom",
      title: "Starting price (UGX)",
      description: 'A plain number, e.g. 50000. Leave empty to show "Price on request".',
      type: "number",
      validation: (r) => r.min(0),
    }),
    defineField({ name: "priceUnit", title: "Price covers", description: "e.g. per 100 cards", type: "string" }),
    defineField({ name: "turnaround", type: "string", description: "e.g. 1–2 working days" }),
    defineField({ name: "minOrder", title: "Minimum order", type: "string" }),
    defineField({ name: "includes", type: "array", of: [defineArrayMember({ type: "string" })] }),
    defineField({
      name: "options",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({ name: "label", type: "string" }),
            defineField({
              name: "values",
              type: "array",
              of: [defineArrayMember({ type: "string" })],
              options: { layout: "tags" },
            }),
          ],
          preview: { select: { title: "label" } },
        }),
      ],
    }),
    defineField({
      name: "idealFor",
      title: "Ideal for",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: { layout: "tags" },
    }),
    defineField({
      name: "faqs",
      title: "FAQs",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({ name: "question", type: "string" }),
            defineField({ name: "answer", type: "text", rows: 3 }),
          ],
        }),
      ],
    }),
  ],
  orderings: [{ title: "Display order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "title", subtitle: "service.title", media: "images.0" } },
});
