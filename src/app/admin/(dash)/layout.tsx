import { Box, Button, Container, Flex, Text } from "@chakra-ui/react";
import { ExternalLink, LogOut } from "lucide-react";
import NextLink from "next/link";
import { logoutAction } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/nav";
import { Logo } from "@/components/ui/logo";
import { requireAdmin } from "@/lib/server/auth";
import { getOverview } from "@/lib/server/admin-data";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const overview = await getOverview().catch(() => null);

  return (
    <Box minH="100dvh" bg="surface.mist">
      <Box as="header" bg="surface" borderBottomWidth="1px" borderColor="line" position="sticky" top={0} zIndex={10}>
        <Container maxW="7xl" py={3}>
          <Flex align="center" justify="space-between" gap={4}>
            <NextLink href="/admin" aria-label="Dashboard home">
              <Logo variant="plain" height="34px" />
            </NextLink>
            <Flex align="center" gap={2}>
              <Text fontSize="sm" color="fg.muted" display={{ base: "none", md: "block" }}>
                {session.email}
              </Text>
              <Button asChild size="sm" variant="ghost" colorPalette="brand">
                <a href="/" target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={16} /> Website
                </a>
              </Button>
              <form action={logoutAction}>
                <Button type="submit" size="sm" variant="outline" colorPalette="brand">
                  <LogOut size={16} /> Sign out
                </Button>
              </form>
            </Flex>
          </Flex>
        </Container>
      </Box>
      <Container maxW="7xl" py={{ base: 4, lg: 8 }}>
        <Flex gap={8} direction={{ base: "column", lg: "row" }}>
          <Box w={{ lg: "220px" }} flexShrink={0}>
            <Box position={{ lg: "sticky" }} top="88px">
              <AdminNav followUpsDue={overview?.follow_ups_due ?? 0} />
            </Box>
          </Box>
          <Box flex="1" minW={0}>
            {children}
          </Box>
        </Flex>
      </Container>
    </Box>
  );
}
