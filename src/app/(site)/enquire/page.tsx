import { Box, Container, Heading, Text } from "@chakra-ui/react";
import { Suspense } from "react";
import { EnquiryFormFromQuery } from "@/components/forms/enquiry-form-from-query";
import { PageHero } from "@/components/sections/misc-sections";
import { Section } from "@/components/ui/primitives";
import { getProducts, getServices } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Request a Quote",
  description:
    "Request a quote from Citrix Solutions for printing, design, branding, signage, websites, events, photography and video, or IT support in Kampala.",
  path: "/enquire",
});

export default async function EnquirePage() {
  const [services, products] = await Promise.all([getServices(), getProducts()]);
  return (
    <>
      <PageHero
        eyebrow="Request a quote"
        title="Tell us about your project."
        description="Three short steps. We reply within one business day with questions or a quotation."
      />
      <Section tone="mist">
        <Container maxW="4xl" px={0}>
          <Box bg="surface" rounded="3xl" p={{ base: 6, md: 10 }} boxShadow="0 30px 60px -30px rgba(0,78,155,0.25)">
            <Heading as="h2" textStyle="h3" color="heading" mb={2}>
              Your enquiry
            </Heading>
            <Text color="fg.muted" mb={8}>
              Choose a service and answer a few questions so we can quote accurately.
            </Text>
            <Suspense>
              <EnquiryFormFromQuery
                services={services.map(({ slug, title, icon }) => ({ slug, title, icon }))}
                products={products.map(({ service, slug, title }) => ({ service, slug, title }))}
              />
            </Suspense>
          </Box>
        </Container>
      </Section>
    </>
  );
}
