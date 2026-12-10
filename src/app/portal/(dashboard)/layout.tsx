import { Container } from "@chakra-ui/react";
import { PortalLogoutButton } from "@/components/portal/forms";
import { PortalNav } from "@/components/portal/nav";
import { PortalFrame } from "@/components/portal/shell";
import { requirePortal } from "@/lib/server/portal-auth";

// Frame for the signed-in dashboard (Phase 4C). The check here sends a
// signed-out visitor to the sign-in page; every page and the PDF route also
// check the session themselves, because a layout is not re-run on every
// navigation.
export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requirePortal();
  return (
    <PortalFrame actions={<PortalLogoutButton />} nav={<PortalNav />}>
      <Container maxW="5xl" py={{ base: 6, md: 10 }}>
        {children}
      </Container>
    </PortalFrame>
  );
}
