import { Box, Center, Container, Flex, Heading, Link, Stack, Text } from "@chakra-ui/react";
import { ArrowLeft } from "lucide-react";
import NextLink from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";

/** Page frame for the customer portal: brand bar, content, small footer. */
export function PortalFrame({
  children,
  actions,
  nav,
}: {
  children: ReactNode;
  actions?: ReactNode;
  /** Dashboard tabs, shown under the brand bar for signed-in customers. */
  nav?: ReactNode;
}) {
  return (
    <Flex minH="100dvh" direction="column" bg="surface.mist">
      <Box as="header" bg="surface" borderBottomWidth="1px" borderColor="line">
        <Container maxW="5xl" py={3}>
          <Flex align="center" justify="space-between" gap={4}>
            <NextLink href="/" aria-label="Citrix Solutions website">
              <Logo variant="plain" height={{ base: "30px", md: "36px" }} />
            </NextLink>
            <Flex align="center" gap={3}>
              <Text fontSize="sm" color="fg.muted" fontWeight="600" display={{ base: "none", sm: "block" }}>
                Customer portal
              </Text>
              {actions}
            </Flex>
          </Flex>
        </Container>
        {nav}
      </Box>
      <Box as="main" flex="1">
        {children}
      </Box>
      <Box as="footer" py={6}>
        <Container maxW="5xl">
          <Text fontSize="xs" color="fg.muted" textAlign="center">
            © {new Date().getFullYear()} Citrix Solutions Ltd · Integrated Solutions for Modern Brand Growth
          </Text>
        </Container>
      </Box>
    </Flex>
  );
}

/** Centred card used by sign-in, password and status pages. */
export function PortalCard({
  title,
  intro,
  children,
  backToSite = true,
}: {
  title: string;
  intro?: ReactNode;
  children?: ReactNode;
  backToSite?: boolean;
}) {
  return (
    <Center px={4} py={{ base: 8, md: 14 }}>
      <Box
        w="full"
        maxW="md"
        bg="surface"
        rounded="3xl"
        p={{ base: 6, md: 9 }}
        boxShadow="0 30px 60px -30px rgba(0,78,155,0.25)"
      >
        <Stack gap={6}>
          <Box>
            <Heading as="h1" fontFamily="heading" fontSize={{ base: "2xl", md: "3xl" }} color="heading">
              {title}
            </Heading>
            {intro && (
              <Text color="fg.muted" fontSize="sm" mt={2}>
                {intro}
              </Text>
            )}
          </Box>
          {children}
          {backToSite && (
            <Link asChild fontSize="sm" color="brand.700" alignSelf="flex-start" py={2}>
              <NextLink href="/">
                <ArrowLeft size={14} /> Back to the website
              </NextLink>
            </Link>
          )}
        </Stack>
      </Box>
    </Center>
  );
}

/** Coloured note above a form (success, warning). */
export function Notice({ tone, children }: { tone: "success" | "warning" | "info"; children: ReactNode }) {
  const colors = {
    success: { bg: "green.50", border: "green.200", fg: "green.800" },
    warning: { bg: "orange.50", border: "orange.200", fg: "orange.800" },
    info: { bg: "brand.50", border: "brand.100", fg: "brand.800" },
  }[tone];
  return (
    <Box
      role={tone === "warning" ? "alert" : "status"}
      bg={colors.bg}
      borderWidth="1px"
      borderColor={colors.border}
      color={colors.fg}
      rounded="xl"
      px={4}
      py={3}
      fontSize="sm"
    >
      {children}
    </Box>
  );
}
