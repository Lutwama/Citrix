// Photos shown on each service page (/services/<service>): `hero` sits beside
// the headline and `gallery` fills the "Our work" section further down.
//
// ADDING PHOTOS
// 1. Put the image in public/images/services/<service>/, e.g.
//    public/images/services/print/business-cards.jpg
// 2. List it below by file name, with a short description of what it shows
//    (`alt`, read out by screen readers and used by search engines).
// 3. Landscape photos about 1600px wide work best. JPG or WebP.
//
// A file starting with "/" is a path from public/ instead, e.g. the licensed
// stock photos in /images/stock/ (see docs/photo-credits.md). Use stock only
// for the hero: the gallery is "Our work" and must show real jobs.
//
// A service with no photos listed shows no gallery, and its hero keeps the
// plain blue layout. Photos uploaded in Sanity Studio take priority over these.

export type ServicePhoto = { file: string; alt: string };

export const servicePhotos: Record<string, { hero?: ServicePhoto; gallery: ServicePhoto[] }> = {
  print: {
    hero: { file: "/images/stock/offset-printing-press.jpg", alt: "Offset printing press running full-colour sheets" },
    gallery: [],
  },
  "graphic-design": {
    hero: { file: "/images/stock/designer-sketching-logos.jpg", alt: "Designer sketching logo concepts at her desk" },
    gallery: [],
  },
  branding: {
    hero: { file: "/images/stock/brand-strategy-flatlay.jpg", alt: "Brand strategy notes, colour swatches and mood images laid out on a table" },
    gallery: [],
  },
  fabrication: {
    hero: { file: "jimo-plastics-shop-sign.jpg", alt: "Jimo Plastics and Home Appliances shop sign installed above the storefront" },
    gallery: [
      { file: "ka-wali-restaurant-sign.jpg", alt: "Ka-Wali Restaurant sign installed above the restaurant entrance" },
      { file: "nassozi-lane-road-signs.jpg", alt: "Reflective Nassozi Lane direction signs glowing at night" },
      { file: "ice-cream-sweethearts-sign.jpg", alt: "Ice Cream Sweethearts signboard ready for installation" },
      { file: "steel-gate.jpg", alt: "Decorative steel gate with orange panels in the workshop" },
      { file: "steel-boxes.jpg", alt: "Batch of blue powder-coated steel boxes made in the workshop" },
      { file: "ugachick-light-box.jpg", alt: "Ugachick light box sign mounted on a building front" },
      { file: "unisex-hair-loft-signboard.jpg", alt: "Long Unisex Hair Loft signboard with printed hairstyle photos" },
    ],
  },
  "web-design": {
    hero: { file: "/images/stock/developers-at-work.jpg", alt: "Web developers working on laptops in a modern office" },
    gallery: [],
  },
  "event-management": {
    hero: { file: "nssf-dinner-hall.jpg", alt: "Guests seated at round tables during the NSSF dinner" },
    gallery: [
      { file: "nssf-dinner-keynote.jpg", alt: "Keynote speaker at the podium addressing guests at the NSSF dinner" },
      { file: "eavca-training-facilitator.jpg", alt: "Facilitator leading a session at the EAVCA training" },
      { file: "nssf-dinner-awards.jpg", alt: "Certificate presentation on stage at the NSSF dinner" },
      { file: "eavca-training-group.jpg", alt: "EAVCA training participants in a group photo in front of the branded backdrop" },
      { file: "eavca-certificate-handover.jpg", alt: "Participant receiving a certificate in front of an EAVCA pull-up banner" },
      { file: "nssf-dinner-guests.jpg", alt: "Guests talking at a dinner table during the NSSF dinner" },
      { file: "eavca-training-room.jpg", alt: "Participants at their workstations during the EAVCA training" },
    ],
  },
  // New services: add real photos to public/images/services/<slug>/ and list
  // them here. Until then these pages use the plain blue hero.
  "media-production": {
    gallery: [],
  },
  "it-solutions": {
    gallery: [],
  },
};

export const servicePhotoUrl = (service: string, file: string) =>
  file.startsWith("/") ? file : `/images/services/${service}/${file}`;
