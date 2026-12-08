import { defineField } from "sanity";

// Drawings from src/components/portfolio/project-art.tsx, shown when there's no
// photo. Keep in step with ProjectArtKind in src/lib/types.ts.
export const artKinds = [
  { title: "Business cards", value: "cards" },
  { title: "Packaging", value: "packaging" },
  { title: "Website", value: "web" },
  { title: "Event stage", value: "event" },
  { title: "Exhibition stand", value: "stand" },
  { title: "Signage", value: "signage" },
  { title: "Social media", value: "social" },
  { title: "Campaign", value: "campaign" },
  { title: "Pylon", value: "pylon" },
  { title: "Light box", value: "lightbox" },
  { title: "Plaque", value: "plaque" },
  { title: "Photo & video shoot", value: "camera" },
  { title: "IT & networking", value: "network" },
];

export const artField = (description: string) =>
  defineField({ name: "art", title: "Illustration", description, type: "string", options: { list: artKinds } });
