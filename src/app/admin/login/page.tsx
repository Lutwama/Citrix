import { Box, Center, Heading, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/forms";
import { Logo } from "@/components/ui/logo";
import { getAdminSession, isAuthConfigured } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getAdminSession()) redirect("/admin");

  return (
    <Center minH="100dvh" bg="surface.mist" px={4} py={10}>
      <Box
        w="full"
        maxW="sm"
        bg="surface"
        rounded="3xl"
        p={{ base: 6, md: 8 }}
        boxShadow="0 30px 60px -30px rgba(0,78,155,0.25)"
      >
        <Stack gap={6}>
          <Logo variant="plain" height="40px" />
          <Box>
            <Heading as="h1" fontFamily="heading" fontSize="2xl" color="heading">
              Team dashboard
            </Heading>
            <Text color="fg.muted" fontSize="sm" mt={1}>
              Sign in to manage enquiries and quotations.
            </Text>
          </Box>
          {isAuthConfigured ? (
            <LoginForm />
          ) : (
            <Text role="alert" color="orange.700" fontSize="sm">
              Sign-in isn&apos;t set up on this server yet. Add the Supabase settings described in docs/phase3-setup.md,
              then restart the site.
            </Text>
          )}
        </Stack>
      </Box>
    </Center>
  );
}
