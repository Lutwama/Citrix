import { CtaBand, PageHero, ProcessSteps } from "@/components/sections/misc-sections";
import { ServicesGrid } from "@/components/sections/services-grid";
import { Section, SectionHeading } from "@/components/ui/primitives";
import { services as fallbackServices } from "@/content/fallback";
import { getServices, getSettings } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Services",
  description:
    "Eight integrated service categories in Kampala: printing, graphic design, branding, signage, web design, events, photography and video, and IT support.",
  path: "/services",
});

export default async function ServicesPage() {
  const [services, settings] = await Promise.all([getServices(), getSettings()]);
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="One partner for every brand touchpoint."
        description="We bring print, design, signage, digital, events, media production and IT support together so your brand looks and feels the same everywhere your customers meet it."
      />
      <Section tone="mist">
        <SectionHeading
          eyebrow={`${services.length} integrated service categories`}
          title="Choose a service to explore"
          description="Each page lists what's included, how we work and how to request a quote."
        />
        <ServicesGrid services={services} />
      </Section>
      <Section>
        <SectionHeading eyebrow="Our process" title="How every project comes together" />
        <ProcessSteps steps={fallbackServices[0].process} />
      </Section>
      <CtaBand whatsapp={settings.whatsapp} />
    </>
  );
}
