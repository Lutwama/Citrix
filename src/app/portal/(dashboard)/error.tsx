"use client";

import { Button, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { PortalEmpty, Section } from "@/components/portal/dashboard";

// Shown if a dashboard page fails to load. No technical detail is shown to the
// customer; the server log keeps the error digest.
export default function PortalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Section>
      <PortalEmpty
        title="We couldn't load this page"
        action={
          <Stack direction={{ base: "column", sm: "row" }} gap={3}>
            <Button rounded="full" colorPalette="brand" onClick={() => reset()}>
              Try again
            </Button>
            <Button asChild rounded="full" variant="outline">
              <NextLink href="/portal">Back to overview</NextLink>
            </Button>
          </Stack>
        }
      >
        <Text as="span">Please try again in a moment. If it keeps happening, contact us on WhatsApp.</Text>
      </PortalEmpty>
    </Section>
  );
}
