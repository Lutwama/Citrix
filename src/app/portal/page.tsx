import { Box, Container, Heading, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { PortalLogoutButton } from "@/components/portal/forms";
import { Notice, PortalFrame } from "@/components/portal/shell";
import { requirePortal } from "@/lib/server/portal-auth";

export const metadata: Metadata = { title: "Your account" };
export const dynamic = "force-dynamic";

// Phase 4B: the signed-in landing page only. Quotations, projects and invoices
// arrive in later phases.

export default async function PortalHome({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const session = await requirePortal();
  const { welcome } = await searchParams;
  const first = session.name.split(/\s+/)[0] || "there";

  return (
    <PortalFrame actions={<PortalLogoutButton />}>
      <Container maxW="3xl" py={{ base: 8, md: 14 }}>
        <Stack gap={6}>
          {welcome === "new" && (
            <Notice tone="success">Your password has been created and your account is active.</Notice>
          )}
          {welcome === "reset" && <Notice tone="success">Your new password has been saved.</Notice>}
          <Box>
            <Heading as="h1" fontFamily="heading" fontSize={{ base: "2xl", md: "4xl" }} color="heading">
              Hello {first}
            </Heading>
            <Text color="fg.muted" mt={2}>
              Welcome to your Citrix Solutions customer portal.
            </Text>
          </Box>
          <Box bg="surface" rounded="2xl" p={{ base: 5, md: 7 }} borderWidth="1px" borderColor="line">
            <Heading as="h2" fontSize="lg" color="heading" mb={4}>
              Your account
            </Heading>
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
              <Box>
                <Text fontSize="xs" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
                  Name
                </Text>
                <Text fontWeight="600">{session.name}</Text>
              </Box>
              {session.business && (
                <Box>
                  <Text fontSize="xs" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
                    Business
                  </Text>
                  <Text fontWeight="600">{session.business}</Text>
                </Box>
              )}
              <Box>
                <Text fontSize="xs" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
                  Signed in as
                </Text>
                <Text fontWeight="600" wordBreak="break-all">
                  {session.email}
                </Text>
              </Box>
            </SimpleGrid>
          </Box>
          <Box bg="surface.mist" rounded="2xl" p={{ base: 5, md: 7 }} borderWidth="1px" borderColor="line">
            <Text fontWeight="600" color="heading">
              More is on the way
            </Text>
            <Text color="fg.muted" fontSize="sm" mt={1}>
              Your quotations, projects and invoices will appear here soon. Until then, contact us on WhatsApp for
              anything you need.
            </Text>
          </Box>
        </Stack>
      </Container>
    </PortalFrame>
  );
}
