// Short names for the service categories, used where space is tight
// (portfolio filters, chips). Pages and navigation use the full title.
const SHORT_LABELS: Record<string, string> = {
  print: "Printing",
  "graphic-design": "Graphic Design",
  branding: "Branding",
  fabrication: "Signage & Fabrication",
  "web-design": "Web Design",
  "event-management": "Events",
  "media-production": "Photography & Media",
  "it-solutions": "IT Solutions",
};

export const shortServiceLabel = ({ slug, title }: { slug: string; title: string }) => SHORT_LABELS[slug] ?? title;
