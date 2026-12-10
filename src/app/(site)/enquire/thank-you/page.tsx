import { Box, Button, Container, Heading, HStack, Stack, Text } from "@chakra-ui/react";
import { ArrowRight, CircleCheckBig } from "lucide-react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { FaWhatsapp } from "react-icons/fa6";
import { Section } from "@/components/ui/primitives";
import { getSettings } from "@/lib/data";
import { SERVICE_NAMES, type ServiceSlug } from "@/lib/enquiry";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Enquiry received", robots: { index: false } };

type Props = { searchParams: Promise<{ ref?: string; service?: string }> };

export default async function ThankYouPage({ searchParams }: Props) {
  const { ref = "", service = "" } = await searchParams;
  const settings = await getSettings();
  // Only show something that looks like one of our references.
  const reference = /^(TEST-)?CS-\d{4}-\d{5}$/.test(ref) ? ref : "";
  const serviceName = SERVICE_NAMES[service as ServiceSlug];
  const message = reference
    ? `Hello Citrix Solutions! I've just sent enquiry ${reference}${serviceName ? ` (${serviceName})` : ""}.`
    : "Hello Citrix Solutions! I've just sent an enquiry on your website.";

  return (
    <Section tone="mist">
      <Container maxW="2xl" px={0}>
        <Stack
          align="center"
          textAlign="center"
          gap={5}
          bg="surface"
          rounded="3xl"
          p={{ base: 8, md: 12 }}
          boxShadow="0 30px 60px -30px rgba(0,78,155,0.25)"
        >
          <Box color="brand.cyan">
            <CircleCheckBig size={72} strokeWidth={1.5} />
          </Box>
          <Heading as="h1" textStyle="h2" color="heading">
            Thank you, your enquiry is in.
          </Heading>
          {reference && (
            <Box px={6} py={3} rounded="xl" bg="surface.mist">
              <Text textStyle="eyebrow" color="fg.muted">
                Your reference
              </Text>
              <Text fontFamily="heading" fontWeight="700" fontSize="2xl" color="heading" letterSpacing="0.04em">
                {reference}
              </Text>
            </Box>
          )}
          <Text color="fg.muted" maxW="md">
            Our team will review it and get back to you within one business day. Please quote your reference when you
            contact us.
          </Text>
          <HStack gap={3} flexWrap="wrap" justify="center">
            <Button asChild size="lg" rounded="full" bg="#25D366" color="white" _hover={{ bg: "#1EBE5A" }} px={7}>
              <a href={whatsappLink(settings.whatsapp, message)} target="_blank" rel="noopener noreferrer">
                <FaWhatsapp /> Continue on WhatsApp
              </a>
            </Button>
            <Button asChild size="lg" rounded="full" variant="outline" colorPalette="brand" px={7}>
              <NextLink href="/services">
                Explore our services <ArrowRight />
              </NextLink>
            </Button>
          </HStack>
        </Stack>
      </Container>
    </Section>
  );
}
