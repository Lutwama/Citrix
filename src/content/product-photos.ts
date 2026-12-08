import type { SanityImage } from "@/lib/types";

// Photos shown beside the title on product pages (/services/<service>/<product>),
// keyed by product slug. They reuse photos from public/images/. Products without
// an entry keep the plain blue header. A photo uploaded in Sanity wins.

export const productPhotos: Record<string, NonNullable<SanityImage>> = {
  signage: {
    url: "/images/services/fabrication/ka-wali-restaurant-sign.jpg",
    alt: "Ka-Wali Restaurant sign installed above the restaurant entrance",
  },
  "light-boxes": {
    url: "/images/services/fabrication/ugachick-light-box.jpg",
    alt: "Ugachick light box sign mounted on a building front",
  },
  "wayfinding-systems": {
    url: "/images/services/fabrication/nassozi-lane-road-signs.jpg",
    alt: "Reflective Nassozi Lane direction signs glowing at night",
  },
  "kiosks-display-units": {
    url: "/images/projects/shop-signs-display-boards/bytebase-display-board.jpg",
    alt: "Bytebase Technologies free-standing display board",
  },
  "corporate-events-conferences": {
    url: "/images/services/event-management/nssf-dinner-keynote.jpg",
    alt: "Keynote speaker at the podium addressing guests at the NSSF dinner",
  },
  "event-branding-backdrops": {
    url: "/images/services/event-management/eavca-training-group.jpg",
    alt: "EAVCA training delegates in a group photo at the branded backdrop",
  },
};
