import { Box, Container, Heading, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { PageHero } from "@/components/sections/misc-sections";
import { Section } from "@/components/ui/primitives";
import { getServices } from "@/lib/data";
import { SERVICE_SLUGS, type ServiceSlug } from "@/lib/enquiry";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ service: string }> };

export function generateStaticParams() {
  return SERVICE_SLUGS.map((service) => ({ service }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { service } = await params;
  const s = (await getServices()).find((x) => x.slug === service);
  if (!s) return {};
  return pageMetadata({
    title: `${s.title}: Request a Quote`,
    description: `Request a quote for ${s.title.toLowerCase()} from Citrix Solutions in Kampala. Tell us what you need and we'll reply within one business day.`,
    path: `/enquire/${service}`,
  });
}

export default async function ServiceEnquiryPage({ params }: Props) {
  const { service } = await params;
  if (!SERVICE_SLUGS.includes(service as ServiceSlug)) notFound();
  const services = await getServices();
  const current = services.find((s) => s.slug === service);
  if (!current) notFound();

  return (
    <>
      <PageHero
        eyebrow="Request a quote"
        title={current.title}
        description="A few questions about your project help us prepare an accurate quotation. We reply within one business day."
      />
      <Section tone="mist">
        <Container maxW="4xl" px={0}>
          <Box bg="surface" rounded="3xl" p={{ base: 6, md: 10 }} boxShadow="0 30px 60px -30px rgba(0,78,155,0.25)">
            <Heading as="h2" textStyle="h3" color="heading" mb={2}>
              Your enquiry
            </Heading>
            <Text color="fg.muted" mb={8}>
              {current.summary}
            </Text>
            <EnquiryForm
              services={services.map(({ slug, title, icon }) => ({ slug, title, icon }))}
              initialService={service}
            />
          </Box>
        </Container>
      </Section>
    </>
  );
}
