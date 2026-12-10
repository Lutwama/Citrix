"use client";

import { Box, Container, Flex } from "@chakra-ui/react";
import { FileText, LayoutDashboard, ListChecks, UserRound } from "lucide-react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/portal", label: "Overview", short: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/portal/requests", label: "My requests", short: "Requests", icon: ListChecks, exact: false },
  { href: "/portal/quotations", label: "My quotations", short: "Quotes", icon: FileText, exact: false },
  { href: "/portal/account", label: "Account", short: "Account", icon: UserRound, exact: false },
] as const;

/** The dashboard tabs. Phones get short labels without icons so all four fit. */
export function PortalNav() {
  const path = usePathname() ?? "/portal";
  return (
    <Box as="nav" aria-label="Customer portal" borderTopWidth="1px" borderColor="line">
      <Container maxW="5xl">
        <Flex gap={1} overflowX="auto" mx={{ base: -2, md: 0 }} px={{ base: 2, md: 0 }} css={{ scrollbarWidth: "none" }}>
          {TABS.map((t) => {
            const active = t.exact ? path === t.href : path === t.href || path.startsWith(`${t.href}/`);
            const Icon = t.icon;
            return (
              <NextLink key={t.href} href={t.href} aria-current={active ? "page" : undefined}>
                <Flex
                  align="center"
                  gap={2}
                  px={{ base: 2.5, sm: 3 }}
                  minH="48px"
                  whiteSpace="nowrap"
                  fontSize="sm"
                  fontWeight="600"
                  color={active ? "brand.700" : "fg.muted"}
                  borderBottomWidth="3px"
                  borderColor={active ? "brand.600" : "transparent"}
                  _hover={{ color: "brand.700" }}
                >
                  <Box as="span" display={{ base: "none", sm: "inline-flex" }}>
                    <Icon size={16} />
                  </Box>
                  <Box as="span" display={{ base: "none", sm: "inline" }}>
                    {t.label}
                  </Box>
                  <Box as="span" display={{ base: "inline", sm: "none" }}>
                    {t.short}
                  </Box>
                </Flex>
              </NextLink>
            );
          })}
        </Flex>
      </Container>
    </Box>
  );
}
