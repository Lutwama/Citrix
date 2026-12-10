import { Button } from "@chakra-ui/react";
import NextLink from "next/link";
import { PortalEmpty, Section } from "@/components/portal/dashboard";

// One answer for "doesn't exist" and "isn't yours", so a reference that belongs
// to someone else reveals nothing.
export default function PortalNotFound() {
  return (
    <Section>
      <PortalEmpty
        title="We couldn't find that"
        action={
          <Button asChild rounded="full" colorPalette="brand">
            <NextLink href="/portal">Back to overview</NextLink>
          </Button>
        }
      >
        Check the reference and try again, or open it from your requests or quotations list.
      </PortalEmpty>
    </Section>
  );
}
