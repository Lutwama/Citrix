// Placeholder content used when Sanity isn't configured (no
// NEXT_PUBLIC_SANITY_PROJECT_ID). Replace by publishing real content in /studio.
import type { Project, Service, SiteSettings, TeamMember, Testimonial } from "@/lib/types";

export const settings: SiteSettings = {
  name: "Citrix Solutions Ltd",
  tagline: "Integrated Solutions for Modern Brand Growth",
  description:
    "Citrix Solutions Ltd is a Kampala-based integrated creative, technology and business solutions company helping businesses, institutions and organisations build, grow and stand out.",
  phone: "+256 708 985 056",
  whatsapp: "256785615450",
  email: "citrixsolutionsltd2025@gmail.com",
  address: "Blue Heights Building, Level 6, Room J506, Nkrumah Road",
  city: "Kampala, Uganda",
  poBox: "P.O. Box 181454, Kampala, Uganda",
  mapEmbedUrl: "https://www.google.com/maps?q=Blue%20Heights%20Building%2C%20Nkrumah%20Road%2C%20Kampala&output=embed",
  hours: "Mon – Sat, 8:00am – 6:00pm",
  socials: [
    { platform: "facebook", url: "https://facebook.com/" },
    { platform: "instagram", url: "https://instagram.com/" },
    { platform: "linkedin", url: "https://linkedin.com/" },
    { platform: "x", url: "https://x.com/" },
  ],
  // Replace with real counts as they grow, e.g. { value: "50+", label: "Brands served" }.
  // The service-count stat is kept in step with the services automatically (see getSettings in src/lib/data.ts).
  stats: [
    { value: "2025", label: "Founded in Kampala" },
    { value: "8", label: "Integrated service categories" },
    { value: "30+", label: "Products to choose from" },
    { value: "1", label: "Point of contact for everything" },
  ],
};

const defaultProcess = [
  { title: "Discover", description: "We listen, ask questions and get clear on your goals, audience and budget." },
  { title: "Design", description: "Concepts, drafts and proofs — refined with your feedback until it's right." },
  { title: "Deliver", description: "Production, launch or execution on schedule, with quality checks at every step." },
  { title: "Grow", description: "We stay on as your partner, helping your brand keep its momentum." },
];

export const services: Service[] = [
  {
    _id: "svc-print",
    title: "Printing Services",
    slug: "print",
    icon: "printer",
    summary: "Business cards, flyers, banners, stickers and large-format printing — sharp, colour-accurate and on time.",
    headline: "Print that looks as good in hand as it did on screen.",
    intro:
      "From short-run digital to large-format and promotional items, we manage the full print workflow: file prep, proofing, production and delivery across Kampala.",
    deliverables: [
      "Business cards",
      "Flyers & brochures",
      "Posters",
      "Banners",
      "Stickers & labels",
      "Corporate stationery",
      "Large-format printing",
      "General commercial printing",
    ],
    process: defaultProcess,
    faqs: [
      {
        question: "What file formats do you accept?",
        answer:
          "Print-ready PDF is best, but we also accept AI, PSD, INDD and high-resolution PNG/JPG. Our team will check every file before it goes to press.",
      },
      {
        question: "How fast is turnaround?",
        answer:
          "Most digital jobs are ready in 24–72 hours. Large-format and bulk orders depend on quantity — we confirm timelines with every quote.",
      },
      {
        question: "Do you deliver?",
        answer: "Yes — we deliver within Kampala and can arrange courier delivery upcountry.",
      },
    ],
    heroImage: null,
    gallery: [],
    seo: {
      title: "Printing Services in Kampala",
      description:
        "Business cards, flyers, brochures, posters, banners, stickers, corporate stationery and large-format printing in Kampala, Uganda, with fast turnaround.",
    },
  },
  {
    _id: "svc-graphic-design",
    title: "Graphic Design",
    slug: "graphic-design",
    icon: "pen-tool",
    summary: "Logos, social media graphics, brochures, company profiles and presentations that tell your story.",
    headline: "Design that makes people stop, look and act.",
    intro:
      "Our designers create visuals that are on-brand and built for purpose — whether it's a campaign, a pitch deck or a month of social content.",
    deliverables: [
      "Logo design",
      "Poster & flyer design",
      "Social media graphics",
      "Brochure design",
      "Company profiles",
      "Presentation design",
      "Creative layouts",
      "Custom graphic design",
    ],
    process: defaultProcess,
    faqs: [
      {
        question: "How many revisions are included?",
        answer: "Every design package includes up to three rounds of revisions so you get exactly what you need.",
      },
      {
        question: "Will I receive the source files?",
        answer: "Yes. On final payment you receive print-ready and editable source files.",
      },
    ],
    heroImage: null,
    gallery: [],
    seo: {
      title: "Graphic Design in Kampala",
      description:
        "Logo, poster, flyer, brochure, company profile, presentation and social media graphic design in Kampala, Uganda.",
    },
  },
  {
    _id: "svc-branding",
    title: "Branding & Corporate Identity",
    slug: "branding",
    icon: "sparkles",
    summary: "Corporate identity, brand guidelines, uniforms, promotional merchandise and corporate gifts.",
    headline: "Build a brand people remember — and trust.",
    intro:
      "We craft brand identities from the ground up or refresh existing ones, delivering a complete, consistent system you can use everywhere.",
    deliverables: [
      "Corporate identity development",
      "Brand guidelines",
      "Logo & brand applications",
      "Corporate stationery",
      "Uniform branding",
      "Promotional merchandise",
      "Corporate gifts",
      "Brand development",
    ],
    process: defaultProcess,
    faqs: [
      {
        question: "How long does a brand identity take?",
        answer: "A full identity typically takes 3–6 weeks, depending on scope and feedback cycles.",
      },
      {
        question: "Can you refresh our existing brand?",
        answer: "Absolutely. We often evolve existing brands while keeping the equity customers already recognise.",
      },
    ],
    heroImage: null,
    gallery: [],
    seo: {
      title: "Branding Company in Uganda | Corporate Identity",
      description:
        "Corporate identity, brand guidelines, uniform branding, promotional merchandise and corporate gifts for businesses and institutions in Uganda.",
    },
  },
  {
    _id: "svc-fabrication",
    title: "Signage & Fabrication",
    slug: "fabrication",
    icon: "hammer",
    summary: "3D letters, illuminated signs, pylons, billboards and vehicle branding — fabricated and installed.",
    headline: "Your brand, built in steel, acrylic and light.",
    intro:
      "We turn your brand into physical structures that work day and night: illuminated signs, pylons, shop fronts, plaques, kiosks and display units. One team takes it from site survey and engineering drawings to fabrication, installation and aftercare across Uganda.",
    deliverables: [
      "3D lettering",
      "Illuminated signs",
      "Light boxes",
      "Pylon signs",
      "Billboards",
      "Shopfront signage",
      "Vehicle branding",
      "Wayfinding signage",
      "Fabrication & installation",
    ],
    process: [
      {
        title: "Survey",
        description:
          "We visit the site, measure, photograph the wall or ground, and check power, access and permit needs.",
      },
      {
        title: "Design & engineer",
        description:
          "A mock-up on a photo of your building, plus shop drawings with materials, fixings and lighting for sign-off.",
      },
      {
        title: "Fabricate",
        description:
          "Cutting, welding, bending and finishing, with every LED and driver tested before anything leaves the workshop.",
      },
      {
        title: "Install & care",
        description:
          "Safe installation by our crew, a final check with you, and warranty support or a maintenance plan afterwards.",
      },
    ],
    faqs: [
      {
        question: "What do you need from me for a quote?",
        answer:
          "The rough size, where it will go, a photo of the wall or site, what it's mounted on, your logo files and your deadline. We confirm exact sizes on a site visit.",
      },
      {
        question: "Which materials do you work with?",
        answer:
          "Stainless steel, mild steel, aluminium, brass, acrylic, aluminium composite panel (ACP), PVC foam board and backlit fabric. We'll recommend what suits your budget, location and how long it needs to last.",
      },
      {
        question: "Will an illuminated sign survive the rain?",
        answer:
          "Yes. Outdoor signs use weatherproof LED modules and sealed IP67-rated power supplies, with drainage and sealed joints so water can't collect inside.",
      },
      {
        question: "Do you handle KCCA and landlord approvals?",
        answer:
          "Yes. For large or outdoor signs we prepare the drawings and paperwork for KCCA or your municipal authority and your landlord, and include any fees in your quote.",
      },
      {
        question: "Is there a warranty?",
        answer:
          "Yes. Every sign comes with a written warranty on workmanship, LEDs and power supplies, with the period stated in your quote. We also offer maintenance plans for cleaning and LED replacement.",
      },
      {
        question: "How long does fabrication take?",
        answer:
          "Smaller jobs like plaques and acrylic signs take a few days. 3D letters and light boxes usually take 1–2 weeks, and pylons or large structures 2–4 weeks, plus any permit time.",
      },
    ],
    heroImage: null,
    gallery: [],
    seo: {
      title: "Signage Fabrication in Kampala",
      description:
        "3D lettering, illuminated signs, light boxes, pylon signs, billboards, shopfronts, vehicle branding and wayfinding, fabricated and installed in Kampala.",
    },
  },
  {
    _id: "svc-web-design",
    title: "Web Design & Digital Solutions",
    slug: "web-design",
    icon: "monitor-smartphone",
    summary: "Mobile-first websites, e-commerce, SEO, digital marketing, business email, domains and hosting.",
    headline: "Websites built to perform — on every screen.",
    intro:
      "We design and build modern, SEO-friendly websites that load fast on Ugandan mobile networks and are easy for your team to update.",
    deliverables: [
      "Website design & development",
      "Mobile-first websites",
      "E-commerce websites",
      "SEO",
      "Digital marketing",
      "Business email solutions",
      "Domain registration",
      "Hosting support",
    ],
    process: defaultProcess,
    faqs: [
      {
        question: "Will I be able to update the website myself?",
        answer: "Yes. We build on a content management system and train your team to edit pages, posts and images.",
      },
      {
        question: "Do you handle hosting and domains?",
        answer: "We can register your .ug or .com domain, set up hosting and configure professional email.",
      },
    ],
    heroImage: null,
    gallery: [],
    seo: {
      title: "Website Design in Uganda | Digital Solutions",
      description:
        "Mobile-first website design and development, e-commerce, SEO, digital marketing, business email, domain registration and hosting support in Uganda.",
    },
  },
  {
    _id: "svc-events",
    title: "Event Management",
    slug: "event-management",
    icon: "calendar-check",
    summary: "Conferences, product launches, exhibitions, brand activations and private events — planned and run end to end.",
    headline: "Events that run smoothly and leave a lasting impression.",
    intro:
      "From concept to clean-up, we handle planning, branding, production and on-the-day coordination so you can focus on your guests.",
    deliverables: [
      "Corporate conferences",
      "Product launches",
      "Seminars & workshops",
      "Exhibitions",
      "Brand activations",
      "Corporate events",
      "Event planning & coordination",
      "Private events",
    ],
    process: defaultProcess,
    faqs: [
      {
        question: "How early should we book?",
        answer: "For large events, 6–8 weeks ahead is ideal. We can turn around smaller events faster.",
      },
      {
        question: "Do you handle event branding too?",
        answer: "Yes — backdrops, banners, stage design, badges and merchandise are all produced in-house.",
      },
    ],
    heroImage: null,
    gallery: [],
    seo: {
      title: "Event Management in Kampala",
      description:
        "Corporate conferences, product launches, seminars, exhibitions, brand activations and private events planned and coordinated in Kampala, Uganda.",
    },
  },
  {
    _id: "svc-media-production",
    title: "Photography, Videography & Media Production",
    slug: "media-production",
    icon: "camera",
    summary: "Corporate and event photography, video production, editing, motion graphics, social content and live streaming.",
    headline: "Professional Photography, Videography & Media Production",
    intro:
      "Tell your story through powerful visuals. Citrix Solutions Ltd provides photography, videography and media production services that help businesses, organisations and individuals communicate their stories, showcase their brands and capture important moments.",
    deliverables: [
      "Professional photography",
      "Corporate photography",
      "Event photography",
      "Videography",
      "Corporate video production",
      "Promotional videos & advertisements",
      "Video editing",
      "Animation & motion graphics",
      "Social media content creation",
      "Documentary coverage",
      "Live streaming",
    ],
    process: [
      {
        title: "Brief",
        description: "We talk through your story, audience, location, date and where the photos or video will be used.",
      },
      {
        title: "Plan",
        description: "A shot list or script, a schedule and a clear quote, so everyone knows what will be captured.",
      },
      {
        title: "Shoot",
        description: "Our crew captures your photos, footage or live stream on the day, with minimal disruption to you.",
      },
      {
        title: "Edit & deliver",
        description: "Selection, editing, colour, graphics and sound, then final files in the formats you need.",
      },
    ],
    faqs: [
      {
        question: "What do you need from me for a quote?",
        answer:
          "Tell us what you want covered or produced, the date and location, how long the shoot or event runs, and where the photos or video will be used. We'll confirm the crew, deliverables and timeline in your quote.",
      },
      {
        question: "Can you cover both photos and video at the same event?",
        answer:
          "Yes. We can provide photography, videography and live streaming together, so one team plans the coverage and delivers everything.",
      },
      {
        question: "Can you produce content for our social media pages?",
        answer:
          "Yes. We create photos, short videos, edits and motion graphics sized for social media, and can tie them in with our graphic design and branding services.",
      },
      {
        question: "How do we receive the final photos and videos?",
        answer:
          "Final files are delivered digitally in the formats and sizes agreed in your quote, ready for print, web, social media or presentations.",
      },
    ],
    heroImage: null,
    gallery: [],
    seo: {
      title: "Photography & Videography in Kampala | Media Production",
      description:
        "Corporate and event photography, videography, promotional videos, editing, motion graphics, social media content and live streaming in Kampala, Uganda.",
    },
  },
  {
    _id: "svc-it-solutions",
    title: "IT Solutions & Technical Support",
    slug: "it-solutions",
    icon: "laptop",
    summary: "Computer sales, repairs and maintenance, software setup, networking, printer support and IT accessories.",
    headline: "Reliable IT Solutions & Technical Support",
    intro:
      "Keep your business connected and productive with Citrix Solutions Ltd. We provide computer sales, repairs, maintenance, software installation, network support and technical assistance for businesses and individuals.",
    deliverables: [
      "Computer sales & supplies",
      "Computer repairs",
      "Computer maintenance",
      "Software installation & configuration",
      "Computer troubleshooting",
      "Network installation & support",
      "IT technical support",
      "Printer installation & support",
      "IT equipment & accessories",
    ],
    process: [
      {
        title: "Assess",
        description: "Tell us what you need or what's gone wrong, and we diagnose the problem or scope the job.",
      },
      {
        title: "Quote",
        description: "A clear quote for the equipment, parts or work needed, before anything is bought or repaired.",
      },
      {
        title: "Fix or install",
        description: "Repairs, installation, configuration and testing, so everything works the way it should.",
      },
      {
        title: "Support",
        description: "Ongoing maintenance and help whenever your computers, network or printers need attention.",
      },
    ],
    faqs: [
      {
        question: "Do you supply computers and accessories?",
        answer:
          "Yes. We supply computers, IT equipment and accessories for offices and individuals. Tell us what you need and we'll quote suitable options.",
      },
      {
        question: "What kinds of computer problems can you fix?",
        answer:
          "We handle repairs, troubleshooting, maintenance and software installation and configuration. Describe the problem and we'll diagnose it and quote before any repair work.",
      },
      {
        question: "Can you set up or support our office network?",
        answer:
          "Yes. We install and support office networks and printers, and provide IT technical support to keep your team connected.",
      },
      {
        question: "Do you support individuals as well as businesses?",
        answer: "Yes. We work with businesses, institutions and individuals.",
      },
    ],
    heroImage: null,
    gallery: [],
    seo: {
      title: "IT Support & Computer Repair in Kampala",
      description:
        "Computer sales, repairs, maintenance, software installation, network installation, printer support and IT technical support in Kampala, Uganda.",
    },
  },
];

const svc = (slug: string) => {
  const s = services.find((x) => x.slug === slug)!;
  return { title: s.title, slug: s.slug };
};

// REAL PROJECTS — photographed jobs, shown before the samples. Photos live in
// public/images/projects/<slug>/ (some reuse the service page photos). Fill in
// `challenge`, `solution`, `result`, `deliverables` or a client `testimonial`
// as you confirm the details; empty fields are simply hidden.
const photo = (url: string, alt: string) => ({ url, alt });
const svcPhoto = (service: string, file: string, alt: string) => photo(`/images/services/${service}/${file}`, alt);
const prjPhoto = (project: string, file: string, alt: string) => photo(`/images/projects/${project}/${file}`, alt);

const realProjects: Project[] = [
  {
    _id: "prj-eavca-training",
    title: "EAVCA training workshop",
    slug: "eavca-training-workshop",
    client: "East Africa Venture Capital Association (EAVCA)",
    industry: "Investment & finance",
    year: "2025",
    duration: "One day (15 October)",
    excerpt:
      "A hands-on training day for EAVCA delegates: facilitated sessions in a computer lab, certificate presentations at the branded backdrop and a closing group photo.",
    cover: svcPhoto("event-management", "eavca-training-group.jpg", "EAVCA training delegates in a group photo at the branded backdrop"),
    services: [svc("event-management")],
    deliverables: [],
    products: ["corporate-events-conferences", "event-branding-backdrops"],
    gallery: [
      prjPhoto("eavca-training-workshop", "speaker.jpg", "Speaker presenting to delegates at the EAVCA training"),
      svcPhoto("event-management", "eavca-training-facilitator.jpg", "Facilitator leading a session at the EAVCA training"),
      svcPhoto("event-management", "eavca-certificate-handover.jpg", "Delegate receiving a certificate in front of an EAVCA pull-up banner"),
      svcPhoto("event-management", "eavca-training-room.jpg", "Delegates at their workstations during the EAVCA training"),
      prjPhoto("eavca-training-workshop", "session.jpg", "Presenter at the front of the training room"),
    ],
    seo: null,
  },
  {
    _id: "prj-nssf-dinner",
    title: "NSSF dinner",
    slug: "nssf-dinner",
    client: "National Social Security Fund (NSSF)",
    industry: "Financial services",
    year: "2025",
    duration: "One evening (13 November)",
    excerpt:
      "An evening dinner for NSSF guests: a full banquet hall of round tables, addresses from the podium and on-stage certificate presentations.",
    cover: svcPhoto("event-management", "nssf-dinner-hall.jpg", "Guests seated at round tables during the NSSF dinner"),
    services: [svc("event-management")],
    deliverables: [],
    products: ["corporate-events-conferences"],
    gallery: [
      svcPhoto("event-management", "nssf-dinner-keynote.jpg", "Keynote speaker at the podium addressing guests at the NSSF dinner"),
      prjPhoto("nssf-dinner", "master-of-ceremonies.jpg", "Host speaking from the podium as guests look on"),
      svcPhoto("event-management", "nssf-dinner-awards.jpg", "Certificate presentation on stage at the NSSF dinner"),
      prjPhoto("nssf-dinner", "banquet-hall.jpg", "The banquet hall filled with guests during the NSSF dinner"),
      svcPhoto("event-management", "nssf-dinner-guests.jpg", "Guests talking at a dinner table during the NSSF dinner"),
    ],
    seo: null,
  },
  {
    _id: "prj-shop-signs",
    title: "Shop signs and display boards",
    slug: "shop-signs-display-boards",
    client: "Retail, hospitality and service businesses",
    industry: "Retail & hospitality",
    excerpt:
      "Shop-front signs, light boxes and free-standing display boards designed, printed, framed and installed for a range of local businesses.",
    cover: svcPhoto("fabrication", "jimo-plastics-shop-sign.jpg", "Jimo Plastics and Home Appliances shop sign installed above the storefront"),
    services: [svc("fabrication"), svc("print")],
    deliverables: [],
    products: ["signage", "light-boxes", "kiosks-display-units"],
    gallery: [
      svcPhoto("fabrication", "ka-wali-restaurant-sign.jpg", "Ka-Wali Restaurant sign installed above the restaurant entrance"),
      svcPhoto("fabrication", "ugachick-light-box.jpg", "Ugachick light box sign mounted on a building front"),
      prjPhoto("shop-signs-display-boards", "bytebase-display-board.jpg", "Bytebase Technologies free-standing display board"),
      svcPhoto("fabrication", "unisex-hair-loft-signboard.jpg", "Long Unisex Hair Loft signboard with printed hairstyle photos"),
      prjPhoto("shop-signs-display-boards", "kapyaka-agencies-sign.jpg", "Kapyaka Agencies sign for bill payments and agent banking"),
      prjPhoto("shop-signs-display-boards", "euromax-display-board.jpg", "Euromax free-standing display board on a steel stand"),
      svcPhoto("fabrication", "ice-cream-sweethearts-sign.jpg", "Ice Cream Sweethearts signboard ready for installation"),
    ],
    seo: null,
  },
  {
    _id: "prj-nassozi-lane",
    title: "Nassozi Lane street signs",
    slug: "nassozi-lane-street-signs",
    client: "Nassozi Lane",
    industry: "Community & public spaces",
    excerpt:
      "Reflective direction signs on steel posts, welded and assembled in our workshop so the lane is easy to find day and night.",
    cover: svcPhoto("fabrication", "nassozi-lane-road-signs.jpg", "Reflective Nassozi Lane direction signs glowing at night"),
    services: [svc("fabrication")],
    deliverables: [],
    products: ["wayfinding-systems"],
    gallery: [
      prjPhoto("nassozi-lane-street-signs", "assembly.jpg", "Nassozi Lane signs being assembled on their posts in the workshop"),
      prjPhoto("nassozi-lane-street-signs", "welding-frame.jpg", "Welding the steel frame for a street sign"),
    ],
    seo: null,
  },
  {
    _id: "prj-steel-metalwork",
    title: "Steel gate and custom metalwork",
    slug: "steel-gate-metalwork",
    client: "Private and commercial clients",
    industry: "Construction & property",
    excerpt:
      "A decorative steel gate, sign frames and a batch of powder-coated steel boxes, all cut, welded and finished in our own workshop.",
    cover: svcPhoto("fabrication", "steel-gate.jpg", "Decorative steel gate with orange panels in the workshop"),
    services: [svc("fabrication")],
    deliverables: [],
    products: [],
    gallery: [
      svcPhoto("fabrication", "steel-boxes.jpg", "Batch of blue powder-coated steel boxes made in the workshop"),
      prjPhoto("steel-gate-metalwork", "frames.jpg", "Steel sign frames laid out in the workshop yard"),
      prjPhoto("steel-gate-metalwork", "ring-frame.jpg", "Round steel frame and wall bracket for a projecting sign"),
    ],
    seo: null,
  },
];

// SAMPLE PROJECTS — they show how the portfolio looks and are labelled
// "Sample" on the site. Replace each with a real project (real client, story
// and photos) and delete the `sample: true` line, or publish real projects in
// /studio, which replaces this list entirely.
type SampleProject = Omit<Project, "_id" | "services" | "cover" | "gallery" | "seo" | "sample"> & {
  services: string[];
};

const sampleProjects: SampleProject[] = [
  {
    title: "Fuel station pylon and forecourt branding",
    slug: "fuel-station-pylon",
    client: "Independent fuel station",
    industry: "Fuel & energy",
    location: "Mukono",
    year: "2025",
    duration: "4 weeks",
    art: "pylon",
    galleryArt: ["pylon", "signage", "lightbox"],
    services: ["fabrication", "branding"],
    excerpt: "A 6-metre illuminated price pylon, canopy fascia and forecourt signs for a station on a busy highway.",
    challenge:
      "Drivers on the highway only saw the station once they were level with it, too late to slow down and turn in. The old painted board was faded and its prices were changed by hand with stickers.",
    solution:
      "We surveyed the site, engineered a 6-metre steel pylon on a concrete foundation and clad it in ACP with an internally lit logo panel and changeable price display. We wrapped the canopy fascia in the brand colours, added forecourt directional signs, and prepared the drawings for the municipal permit.",
    result:
      "A station that drivers can see from several hundred metres away, day and night, with prices the team updates in minutes.",
    deliverables: [
      "Structural drawings and permit paperwork",
      "6m illuminated pylon with price display",
      "Canopy fascia cladding",
      "Forecourt and directional signs",
      "Installation and electrical connection",
    ],
    products: ["pylon-totem-signs", "shopfronts-acp-cladding", "wayfinding-systems"],
    testimonial: null,
  },
  {
    title: "Pharmacy chain light boxes and shop fronts",
    slug: "pharmacy-light-boxes",
    client: "Pharmacy chain",
    industry: "Health & retail",
    location: "Kampala and Entebbe",
    year: "2025",
    duration: "5 weeks",
    art: "lightbox",
    galleryArt: ["lightbox", "signage", "cards"],
    services: ["fabrication", "branding"],
    excerpt: "One standard shop front rolled out to five branches, from mall units to roadside shops.",
    challenge:
      "Each branch had been signed by a different supplier over the years, so the chain looked like five unrelated pharmacies. Several signs had failed LEDs and went dark at night, when the pharmacies were busiest.",
    solution:
      "We designed one shop-front standard: an ACP fascia with halo-lit stainless steel letters, plus a double-sided projecting light box so the green cross is visible along the street. We measured every branch, adapted the design to each frontage, and replaced all lighting with weatherproof LEDs and IP67 power supplies on timers.",
    result:
      "Five branches that are instantly recognisable as one chain, lit reliably every evening, with a design ready for the next branch.",
    deliverables: [
      "Shop-front design standard",
      "Halo-lit 3D letters for 5 branches",
      "Double-sided projecting light boxes",
      "ACP fascia cladding",
      "Timers and maintenance plan",
    ],
    products: ["light-boxes", "3d-channel-letters", "shopfronts-acp-cladding"],
    testimonial: null,
  },
  {
    title: "Campus commissioning plaque, gantry and wayfinding",
    slug: "campus-plaque-wayfinding",
    client: "Vocational training institute",
    industry: "Education",
    location: "Gulu",
    year: "2025",
    duration: "6 weeks",
    art: "plaque",
    galleryArt: ["plaque", "pylon", "signage"],
    services: ["fabrication", "event-management"],
    excerpt: "An entrance gantry, engraved commissioning plaque and campus-wide signs, ready for an official opening.",
    challenge:
      "A donor-funded campus was opening on a fixed date with government guests. It needed a proper entrance, a plaque for the ceremony and signs to guide visitors and new students around six buildings.",
    solution:
      "We fabricated a painted steel entrance gantry with the institute's name, engraved a granite and brass commissioning plaque with the donors' logos, and produced a full wayfinding set: a site directory at the gate, directional posts and room signs for every building. We also supplied the stage backdrop for the opening.",
    result:
      "Everything installed a week before the opening, and a sign system the institute can extend as new buildings are added.",
    deliverables: [
      "Steel entrance gantry",
      "Granite and brass commissioning plaque",
      "Site directory and directional posts",
      "Room and door signs",
      "Opening-day stage backdrop",
    ],
    products: ["billboard-structures", "plaques-engraving", "wayfinding-systems", "event-branding-backdrops"],
    testimonial: null,
  },
  {
    title: "Mobile money kiosk roll-out",
    slug: "mobile-money-kiosks",
    client: "Mobile money agent network",
    industry: "Telecoms & finance",
    location: "Central and Eastern Uganda",
    year: "2025",
    duration: "6 weeks",
    art: "stand",
    galleryArt: ["stand", "lightbox", "campaign"],
    services: ["fabrication", "print"],
    excerpt: "Twenty identical branded kiosks built, branded and delivered to agents in eight towns.",
    challenge:
      "Agents were working from improvised tables and umbrellas, so customers couldn't easily spot an official agent, and there was nowhere secure to keep cash and stock overnight.",
    solution:
      "We designed a lockable steel kiosk with a branded roof panel, price and tariff boards and a counter, built a prototype for approval, then produced the full batch of 20 to the same standard and delivered them town by town.",
    result:
      "A consistent, secure kiosk that customers recognise in every town, built so new agents can be added quickly.",
    deliverables: [
      "Kiosk design and prototype",
      "20 lockable steel kiosks",
      "Branded panels and tariff boards",
      "Delivery to 8 towns",
    ],
    products: ["kiosks-display-units", "banners-billboards", "stickers-labels"],
    testimonial: null,
  },
  {
    title: "Coffee roaster brand identity",
    slug: "coffee-roaster-identity",
    client: "Specialty coffee roaster",
    industry: "Food & beverage",
    location: "Kampala",
    year: "2025",
    duration: "5 weeks",
    art: "cards",
    galleryArt: ["cards", "packaging", "signage"],
    services: ["branding", "print"],
    excerpt: "A full identity for a Ugandan coffee roaster preparing to sell in supermarkets and cafés.",
    challenge:
      "The roaster had great coffee but a home-made logo that looked out of place next to imported brands on supermarket shelves.",
    solution:
      "We ran a discovery session, built an identity around the coffee's origin, and rolled it out across bags, business cards, stationery and the café sign.",
    result:
      "A premium, consistent look across packaging, print and signage that gave the client the confidence to pitch to retail buyers.",
    deliverables: [
      "Logo and identity system",
      "Brand guidelines",
      "Coffee bag labels",
      "Business cards and stationery",
      "Café signage",
    ],
    products: ["logo-design", "brand-guidelines", "stickers-labels", "business-cards", "signage"],
    testimonial: null,
  },
  {
    title: "Fintech conference",
    slug: "fintech-conference",
    client: "Fintech industry association",
    industry: "Banking & finance",
    location: "Kampala",
    year: "2025",
    duration: "8 weeks",
    art: "event",
    galleryArt: ["event", "stand", "social"],
    services: ["event-management", "graphic-design"],
    excerpt: "Planning, branding and on-the-day management for a two-day conference with exhibitors and speakers.",
    challenge:
      "A first-time conference needed to look established, run smoothly for hundreds of delegates, and give sponsors visible returns.",
    solution:
      "We managed venue and vendors, designed the event identity, produced the stage, backdrops and exhibitor booths, and ran registration on the day.",
    result:
      "A professionally run event with consistent branding from the invitations to the stage, and sponsors placed where delegates could see them.",
    deliverables: [
      "Event identity",
      "Stage and backdrop",
      "Exhibition booths",
      "Delegate kits and badges",
      "Social media campaign",
    ],
    products: [
      "corporate-events-conferences",
      "event-branding-backdrops",
      "exhibition-stands",
      "conference-kits",
      "social-media-design",
    ],
    testimonial: null,
  },
  {
    title: "Real-estate agency website",
    slug: "real-estate-website",
    client: "Real-estate agency",
    industry: "Real estate",
    location: "Kampala",
    year: "2025",
    duration: "4 weeks",
    art: "web",
    galleryArt: ["web", "social", "campaign"],
    services: ["web-design"],
    excerpt: "A fast, mobile-first property website where buyers can browse listings and enquire on WhatsApp.",
    challenge:
      "Listings were only shared in WhatsApp groups, so the agency had no searchable place to send buyers and no way to look established online.",
    solution:
      "We designed and built a listings website the team can update themselves, with WhatsApp enquiry buttons on every property and a light design that loads fast on mobile data.",
    result: "A professional online home for the agency's listings that the team updates without a developer.",
    deliverables: [
      "Website design and build",
      "Property listings editor",
      "WhatsApp enquiry buttons",
      "Domain, hosting and email",
    ],
    products: ["business-website", "hosting-domain-email", "website-maintenance"],
    testimonial: null,
  },
  {
    title: "Bottled-water packaging",
    slug: "bottled-water-packaging",
    client: "Bottled-water brand",
    industry: "FMCG",
    location: "Wakiso",
    year: "2025",
    duration: "3 weeks",
    art: "packaging",
    galleryArt: ["packaging", "campaign", "cards"],
    services: ["print", "branding"],
    excerpt: "New labels and cartons for a water brand expanding into supermarkets.",
    challenge:
      "The old labels peeled when wet and looked inconsistent across bottle sizes, which made the product look cheaper than it was.",
    solution:
      "We redesigned the label system for every bottle size and printed it on waterproof vinyl, with matching cartons and point-of-sale posters.",
    result: "Labels that stay sharp in the cold chain and a consistent family look across the whole range.",
    deliverables: [
      "Label design for 4 bottle sizes",
      "Waterproof label printing",
      "Printed cartons",
      "Point-of-sale posters",
    ],
    products: ["stickers-labels", "packaging-boxes", "poster-flyer-design"],
    testimonial: null,
  },
  {
    title: "Savings account campaign",
    slug: "savings-campaign",
    client: "Commercial bank",
    industry: "Banking & finance",
    location: "Countrywide",
    year: "2025",
    duration: "6 weeks",
    art: "campaign",
    galleryArt: ["campaign", "social", "cards"],
    services: ["graphic-design", "print"],
    excerpt: "Campaign artwork and print for a savings product, from billboards to branch flyers.",
    challenge:
      "The bank needed one campaign look that worked on billboards, in branches and on social media, delivered to branches across the country at the same time.",
    solution:
      "We created the campaign artwork, adapted it to every format, and printed and delivered branch kits with flyers, pull-ups and posters.",
    result:
      "One consistent campaign across billboards, branches and social media, launched on the same day nationwide.",
    deliverables: [
      "Campaign concept and artwork",
      "Billboard skins",
      "Branch pull-ups and posters",
      "Flyers",
      "Social media adverts",
    ],
    products: [
      "poster-flyer-design",
      "banners-billboards",
      "pull-up-banners",
      "flyers-brochures",
      "social-media-design",
    ],
    testimonial: null,
  },
  {
    title: "Agricultural expo stand",
    slug: "agri-expo-stand",
    client: "Agricultural supplier",
    industry: "Agriculture",
    location: "Mbarara",
    year: "2025",
    duration: "2 weeks",
    art: "stand",
    galleryArt: ["stand", "event", "campaign"],
    services: ["event-management", "fabrication"],
    excerpt: "A custom exhibition stand and giveaways for a regional agricultural show.",
    challenge:
      "The client was exhibiting upcountry for the first time and needed a stand that drew farmers in and could be reused at future shows.",
    solution:
      "We designed a modular stand with a branded counter and product displays, printed the graphics, and transported, built and dismantled it on site.",
    result: "A reusable stand the client can rebrand for future shows, plus branded giveaways for visitors.",
    deliverables: [
      "3D stand design",
      "Modular stand build",
      "Printed graphics",
      "Branded giveaways",
      "Set-up and dismantling",
    ],
    products: ["exhibition-stands", "promotional-items", "pull-up-banners"],
    testimonial: null,
  },
  {
    title: "Safari lodge rebrand",
    slug: "safari-lodge-rebrand",
    client: "Safari lodge group",
    industry: "Hospitality & tourism",
    location: "Western Uganda",
    year: "2025",
    duration: "7 weeks",
    art: "signage",
    galleryArt: ["signage", "web", "cards"],
    services: ["branding", "web-design"],
    excerpt: "A refreshed identity and booking-ready website for a group of lodges.",
    challenge:
      "Each lodge had grown its own look, so international visitors couldn't tell they belonged to one group, and the old website didn't work on phones.",
    solution:
      "We brought the lodges under one refreshed identity, updated the signage and printed materials, and built a mobile-friendly website with enquiry forms.",
    result: "A single, recognisable brand across all lodges and a website that works for travellers on any device.",
    deliverables: ["Brand refresh", "Lodge signage", "Menus and printed materials", "Website redesign"],
    products: ["rebranding", "signage", "menu-invitation-certificate-design", "website-redesign"],
    testimonial: null,
  },
  {
    title: "Clinic signage and wayfinding",
    slug: "clinic-signage",
    client: "Private clinic",
    industry: "Health",
    location: "Kampala",
    year: "2025",
    duration: "3 weeks",
    art: "signage",
    galleryArt: ["signage", "cards", "campaign"],
    services: ["fabrication", "branding"],
    excerpt: "Outdoor signage, indoor wayfinding and office branding for a new clinic.",
    challenge: "Patients struggled to find the clinic from the road and then to find departments inside the building.",
    solution:
      "We installed an illuminated 3D sign facing the road, directional signs for every department, and frosted-glass branding for consultation rooms.",
    result: "A clinic that is easy to find day and night, and a calm, professional interior for patients.",
    deliverables: ["Illuminated 3D sign", "Wayfinding signs", "Frosted-glass branding", "Staff ID cards"],
    products: ["3d-channel-letters", "wayfinding-systems", "office-branding"],
    testimonial: null,
  },
  {
    title: "Innovation hub social media kit",
    slug: "innovation-hub-social-kit",
    client: "Tech innovation hub",
    industry: "Technology",
    location: "Kampala",
    year: "2025",
    duration: "2 weeks",
    art: "social",
    galleryArt: ["social", "event", "web"],
    services: ["graphic-design"],
    excerpt: "Reusable social media templates so the hub's team can post on-brand every week.",
    challenge:
      "The hub posted almost daily, but every post looked different and the team had no designer to keep it consistent.",
    solution:
      "We designed a set of editable templates for events, announcements and success stories, and trained the team to use them.",
    result: "A consistent feed the team produces in-house in minutes, without waiting for a designer.",
    deliverables: ["Social media template kit", "Event and announcement posts", "Team training session"],
    products: ["social-media-design", "presentation-pitch-deck-design"],
    testimonial: null,
  },
];

export const projects: Project[] = [
  ...realProjects,
  ...sampleProjects.map(({ services: svcs, ...p }, i) => ({
    ...p,
    _id: `prj-${i}`,
    sample: true,
    cover: null,
    services: svcs.map(svc),
    gallery: [],
    seo: null,
  })),
];

// Insights articles live in ./posts.ts.
export { categories, posts } from "./posts";

// Real client quotes only. Testimonial sections stay hidden while this is empty.
// Ask the client's permission first, e.g.:
//   { _id: "t1", quote: "…", name: "Grace N.", role: "Marketing Lead", company: "Client company" },
export const testimonials: Testimonial[] = [];

// Team section on the About page; hidden while this is empty. Add real people,
// with a photo in public/team/ if you have one, e.g.:
//   { _id: "m1", name: "Full name", role: "Founder & Creative Director", photo: { url: "/team/name.jpg" } },
export const team: TeamMember[] = [];
