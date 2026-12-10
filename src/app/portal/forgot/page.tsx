import { Link } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { ForgotPasswordForm } from "@/components/portal/forms";
import { PortalCard, PortalFrame } from "@/components/portal/shell";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPage() {
  return (
    <PortalFrame>
      <PortalCard
        title="Reset your password"
        intro="Enter the email you sign in with. Citrix Solutions will send you a secure reset link on WhatsApp."
      >
        <ForgotPasswordForm />
        <Link asChild fontSize="sm" color="brand.700" fontWeight="600" alignSelf="flex-start" py={2}>
          <NextLink href="/portal/login">Back to sign in</NextLink>
        </Link>
      </PortalCard>
    </PortalFrame>
  );
}
