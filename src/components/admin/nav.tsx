"use client";

import { Box, Flex, Text } from "@chakra-ui/react";
import { BarChart3, CalendarClock, FileText, Inbox, LayoutDashboard, Settings, Users } from "lucide-react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";

export const ADMIN_LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/quotations", label: "Quotations", icon: FileText },
  { href: "/admin/follow-ups", label: "Follow-ups", icon: CalendarClock },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminNav({ followUpsDue = 0 }: { followUpsDue?: number }) {
  const pathname = usePathname();
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  return (
    <Flex
      as="nav"
      aria-label="Dashboard"
      direction={{ base: "row", lg: "column" }}
      gap={1}
      overflowX={{ base: "auto", lg: "visible" }}
      pb={{ base: 1, lg: 0 }}
    >
      {ADMIN_LINKS.map(({ href, label, icon: Icon }) => (
        <NextLink key={href} href={href} aria-current={active(href) ? "page" : undefined}>
          <Flex
            align="center"
            gap={3}
            px={3}
            py={2.5}
            rounded="lg"
            whiteSpace="nowrap"
            fontWeight={active(href) ? "700" : "500"}
            color={active(href) ? "white" : "ink"}
            bg={active(href) ? "brand.blue" : "transparent"}
            _hover={active(href) ? undefined : { bg: "surface.mist" }}
          >
            <Icon size={18} />
            <Text as="span">{label}</Text>
            {href === "/admin/follow-ups" && followUpsDue > 0 && (
              <Box
                as="span"
                ms="auto"
                bg="orange.500"
                color="white"
                fontSize="xs"
                fontWeight="700"
                rounded="full"
                px={2}
                lineHeight="1.6"
              >
                {followUpsDue}
              </Box>
            )}
          </Flex>
        </NextLink>
      ))}
    </Flex>
  );
}
