# Citrix Solutions Ltd — Website Build Plan

## Context
Citrix Solutions Ltd is a Ugandan company that offers **print, graphic design, branding, web design and event management**. It needs a marketing website that follows its brand guide (`citrix.pdf`), shows its portfolio, generates leads through a quote form and WhatsApp, and lets the team update content without a developer. The project folder only holds the PDF, so this is a new build to be deployed on Vercel.

**Decisions made with the user**
- **Content:** Sanity headless CMS
- **v1 scope:** full site
- **Features:** quote form, WhatsApp and call CTAs, blog
- **Quote-form delivery:** Resend email
- **Visual style:** bold and animated
- **Assets:** vector logo files exist; copy is placeholder for now

## Brand tokens (from citrix.pdf)
| Token | Hex | Use |
|---|---|---|
| `brand.blue` | #004E9B | Primary: buttons, headings, dark sections |
| `brand.cyan` | #0091B9 | Accent: links, highlights, "SOLUTIONS LTD" |
| `brand.teal` | #115B70 | Secondary headings, footer |
| `brand.ice` | #BAE4F0 | Light section backgrounds, badges |

- **Fonts:**
  - **Exo** for headings (SemiBold 600 for titles, Bold 700 for subtitles), loaded with `next/font/google`.
  - **Clear Sans** for body text (Regular). It is not on Google Fonts, so it will be self-hosted with `next/font/local` (Intel, Apache-2.0 licence) from `src/fonts/`.
- **Logo:** horizontal lockup, stacked lockup and icon only. Each has white, ice and blue background variants. They go in `public/brand/` as SVGs taken from the user's vector files.
- **Swirl pattern:** an SVG background motif for the hero, CTA bands and footer.

## Tech stack
- **Next.js 15** (App Router, TypeScript, React 19, RSC-first), deployed on Vercel
- **Chakra UI v3:** `createSystem` holds the brand tokens and semantic tokens, and recipes cover Button, Heading and Card. The provider is a client component in `src/components/ui/provider.tsx`.
- **lucide-react** for icons
- **Sanity:** `next-sanity` with the Studio embedded at `/studio`, GROQ queries, `sanity typegen` for types, `@sanity/image-url` combined with `next/image`
- **TanStack:**
  - **TanStack Form + Zod** for the quote form (validation and multi-step state)
  - **TanStack Query:** `useMutation` for submitting the form, `useInfiniteQuery` for "load more" on the portfolio and blog
- **motion** (Framer Motion) for scroll reveals, hero animation and page transitions
- **embla-carousel-react** for the testimonials and featured-work sliders
- **nuqs** to keep portfolio and blog filters in the URL (shareable links)
- **Resend + React Email** for the branded lead notification and the client auto-reply
- **@vercel/analytics + @vercel/speed-insights**
- **Tooling:** ESLint, Prettier, pnpm

## Folder structure
```
src/
  app/
    (site)/layout.tsx            # Header, Footer, WhatsApp FAB, providers
    (site)/page.tsx              # Home
    (site)/about/page.tsx
    (site)/services/page.tsx
    (site)/services/[slug]/page.tsx
    (site)/portfolio/page.tsx
    (site)/portfolio/[slug]/page.tsx
    (site)/blog/page.tsx
    (site)/blog/[slug]/page.tsx
    (site)/contact/page.tsx      # Enquiry form + contact details + map
    (site)/enquire/...           # /enquire, /enquire/[service], /enquire/thank-you
    admin/...                    # Private team dashboard (see docs/phase3-setup.md)
    studio/[[...tool]]/page.tsx  # Embedded Sanity Studio
    api/enquiries/route.ts       # Validate → spam/rate checks → save to Supabase → alert email
    api/revalidate/route.ts      # Sanity webhook → revalidateTag
    sitemap.ts, robots.ts, opengraph-image.tsx, not-found.tsx
  components/
    ui/        # provider, theme toggle-free primitives, Logo, SwirlPattern
    layout/    # Header (sticky, mobile Drawer), Footer, WhatsAppFab
    sections/  # Hero, ServicesGrid, StatsBand, FeaturedWork, Process, Testimonials, CtaBand, LogoCloud
    portfolio/ # ProjectCard, FilterBar, ProjectGallery (lightbox)
    blog/      # PostCard, PortableTextRenderer
    forms/     # EnquiryForm (three steps, service-specific questions)
    admin/     # Dashboard UI: nav, filters, forms, quotation builder
  theme/       # system.ts (tokens, semanticTokens, textStyles), recipes/
  sanity/      # client.ts, queries.ts, image.ts, schemaTypes/*, types (generated)
  emails/      # enquiry-emails.tsx (team alert, customer confirmation, quotation notice)
  lib/         # schemas (zod), whatsapp.ts (wa.me link builder), seo.ts (JSON-LD)
  fonts/       # ClearSans-*.woff2
```

## Sanity schemas
- `siteSettings` (singleton): phone numbers, WhatsApp number, email, address (Kampala), map embed, socials, default SEO
- `service`: title, slug, icon (Lucide name), summary, body (Portable Text), deliverables[], process steps, FAQ[], hero image, order
- `project`: title, slug, client, service refs, cover, gallery[], challenge/solution/result, year, featured flag
- `post`, `author`, `category`: blog content
- `testimonial`: quote, name, company, logo
- `teamMember`: name, role, photo
- `clientLogo`
- Each document type gets an `seo` object.

Data is fetched in Server Components with `sanityFetch` and tagged so it can be revalidated. A Sanity webhook calls `/api/revalidate` (secret-protected), so pages update within seconds of publishing without a redeploy.

## Page content
- **Home:**
  - Hero with an animated swirl, the tagline, and two CTAs: "Get a Quote" and "WhatsApp Us"
  - Grid of the 5 services
  - Stats band
  - Featured work carousel
  - 4-step process
  - Testimonials and client logos
  - Latest 3 posts
  - CTA band
- **Services:** an overview page plus one page each for Print, Graphic Design, Branding, Web Design and Event Management. Each detail page has its deliverables, process, related projects, FAQ and a CTA.
- **Portfolio:** grid with service filters held in the URL via nuqs, "load more", and case-study detail pages with a gallery lightbox.
- **About:** the company story, values, team, and why choose Citrix.
- **Blog:** list page with category filters, and post pages rendered with Portable Text.
- **Contact:** the multi-step quote form. The steps are service(s), project details, budget range in UGX, timeline, and contact info. The page also shows a contact card and a Google Map embed.
- **Global:** a floating WhatsApp button that pre-fills a message, click-to-call in the header on mobile, and a sticky header.

## Enquiry flow
Enquiries are stored in Supabase (Postgres), not only emailed. Full details are in `docs/phase3-setup.md`.
1. The form (`src/components/forms/enquiry-form.tsx`) POSTs to `/api/enquiries` with any attachments.
2. The route validates with the shared Zod schema (`src/lib/enquiry.ts`), checks the honeypot, form timing and a database rate limit, checks file types by their content, then saves everything in one transaction (`submit_enquiry`).
3. Only after the save succeeds does the customer see the thank-you page with their reference (CS-YYYY-NNNNN). The team gets an email alert; customer emails stay off until a sending domain is verified.
4. The team manages enquiries, customers, quotations (UGX or USD, branded PDF), follow-ups and reports at `/admin`.

## SEO, performance and accessibility
- The Metadata API is used on every route, with `generateStaticParams` for the slug pages.
- Each page has JSON-LD: `LocalBusiness` (Kampala, UG), `Service`, `Article` and `BreadcrumbList`.
- `sitemap.ts` is built from Sanity slugs. There is also a `robots.ts` and a dynamic OG image using the brand colours.
- `next/image` uses Sanity's CDN. Motion respects `prefers-reduced-motion`.
- Targets: Lighthouse ≥ 90 on every metric and colour contrast that passes AA. Cyan on white needs checking for small text; use blue for small text.

## Environment variables (Vercel)
- `NEXT_PUBLIC_SANITY_PROJECT_ID`
- `NEXT_PUBLIC_SANITY_DATASET`
- `SANITY_API_READ_TOKEN`
- `SANITY_REVALIDATE_SECRET`
- `RESEND_API_KEY`
- `QUOTE_TO_EMAIL`
- `QUOTE_FROM_EMAIL` (needs a verified domain in Resend)
- `SEND_CUSTOMER_EMAILS` (`true` only once the domain is verified)
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL` (see docs/phase3-setup.md)
- `NEXT_PUBLIC_SITE_URL`

## Build phases
1. **Scaffold:** `create-next-app` (TS, App Router, src/). Install dependencies. Set up the Chakra provider, the brand theme system and the fonts. Add the Logo and SwirlPattern components.
2. **Layout shell:** Header with a mobile drawer, Footer, WhatsApp FAB, analytics.
3. **Sanity:** create the project, add the schemas and embed the Studio. Set up the queries, typegen and the revalidate webhook. Seed placeholder content.
4. **Pages:** Home sections, then Services, Portfolio, About, Blog, Contact.
5. **Quote form + Resend:** the form, the API route and the email templates.
6. **SEO pass:** metadata, JSON-LD, sitemap, OG image, 404 page.
7. **Motion polish + accessibility and performance audit**
8. **Deploy:** link to Vercel, set the env vars, add the Sanity CORS origin and webhook, and connect the domain.

## Verification
- `pnpm build` and `pnpm lint` pass, and TypeScript reports no errors.
- Run the dev server and open each route in the browser pane. Check desktop and mobile (375px) layouts, the mobile drawer and the WhatsApp link format.
- Publish a test project in `/studio` and confirm it appears on `/portfolio` after revalidation.
- Submit the quote form with Resend's test mode (`delivered@resend.dev`). Confirm both emails send and that validation errors show for bad input.
- Lighthouse run on Home and on a detail page. Validate the JSON-LD with the Rich Results test.
- Deploy a Vercel preview and smoke-test it.

## Needed from the user before or while building
- The SVG logo files (to go in `public/brand/`)
- The WhatsApp number, phone, email and physical address
- The domain for Resend sending verification
- Social links
- A Sanity account; the free plan is fine
