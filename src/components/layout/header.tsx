"use client";

import {
  Box,
  Button,
  CloseButton,
  Container,
  Drawer,
  Flex,
  HStack,
  IconButton,
  Link,
  Menu,
  Portal,
  Stack,
} from "@chakra-ui/react";
import { ArrowRight, ChevronDown, Menu as MenuIcon, Phone } from "lucide-react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ColorModeButton } from "@/components/ui/color-mode";
import { Logo } from "@/components/ui/logo";
import { ServiceIcon } from "@/components/ui/service-icon";
import { NAV } from "@/lib/nav";
import type { ServiceSummary } from "@/lib/types";
import { telLink } from "@/lib/whatsapp";

type NavService = Pick<ServiceSummary, "slug" | "title" | "icon">;

export function Header({ phone, services }: { phone: string; services: NavService[] }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu after navigating (adjusting state during render,
  // as React recommends, rather than in an effect).
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
    setServicesOpen(false);
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Box
      as="header"
      position="sticky"
      top="0"
      zIndex="sticky"
      bg={scrolled ? "header" : "bg"}
      backdropFilter={scrolled ? "saturate(180%) blur(12px)" : undefined}
      borderBottomWidth="1px"
      borderColor={scrolled ? "line" : "transparent"}
      transition="all 0.2s"
    >
      <Container maxW="7xl">
        <Flex h={{ base: 16, md: 20 }} align="center" justify="space-between" gap={6}>
          <Link asChild _hover={{ textDecoration: "none" }} aria-label="Citrix Solutions — home">
            <NextLink href="/">
              <Logo variant="plain" height={{ base: "44px", md: "56px" }} />
            </NextLink>
          </Link>

          <HStack as="nav" aria-label="Main" gap={1} display={{ base: "none", lg: "flex" }}>
            <Menu.Root positioning={{ placement: "bottom-start" }}>
              <Menu.Trigger asChild>
                <Button
                  variant="ghost"
                  px={4}
                  rounded="full"
                  fontWeight="600"
                  fontFamily="heading"
                  fontSize="md"
                  color={isActive("/services") ? "heading" : "fg"}
                  bg={isActive("/services") ? "surface.mist" : undefined}
                  _hover={{ color: "heading", bg: "surface.mist" }}
                >
                  Services <ChevronDown size={16} />
                </Button>
              </Menu.Trigger>
              <Portal>
                <Menu.Positioner>
                  <Menu.Content minW="340px" p={2} rounded="xl">
                    <Menu.Item value="/services" asChild py={2.5} px={3} rounded="lg" fontWeight="700" color="heading">
                      <NextLink href="/services">
                        All services <ArrowRight size={16} />
                      </NextLink>
                    </Menu.Item>
                    <Menu.Separator />
                    {services.map((s) => (
                      <Menu.Item key={s.slug} value={s.slug} asChild py={2.5} px={3} rounded="lg" gap={3}>
                        <NextLink href={`/services/${s.slug}`}>
                          <Box color="brand.cyan" flexShrink={0}>
                            <ServiceIcon name={s.icon} size={18} />
                          </Box>
                          {s.title}
                        </NextLink>
                      </Menu.Item>
                    ))}
                  </Menu.Content>
                </Menu.Positioner>
              </Portal>
            </Menu.Root>
            {NAV.filter((n) => n.href !== "/contact" && n.href !== "/services").map((item) => (
              <Link
                key={item.href}
                asChild
                px={4}
                py={2}
                rounded="full"
                fontWeight="600"
                fontFamily="heading"
                color={isActive(item.href) ? "heading" : "fg"}
                bg={isActive(item.href) ? "surface.mist" : undefined}
                _hover={{ color: "heading", bg: "surface.mist", textDecoration: "none" }}
              >
                <NextLink href={item.href} aria-current={isActive(item.href) ? "page" : undefined}>
                  {item.label}
                </NextLink>
              </Link>
            ))}
          </HStack>

          <HStack gap={2}>
            <ColorModeButton />
            <IconButton
              asChild
              aria-label="Call us"
              variant="ghost"
              color="heading"
              display={{ base: "inline-flex", lg: "none" }}
              rounded="full"
            >
              <a href={telLink(phone)}>
                <Phone />
              </a>
            </IconButton>
            <Button asChild colorPalette="brand" rounded="full" px={6} display={{ base: "none", sm: "inline-flex" }}>
              <NextLink href="/contact">
                Get a quote <ArrowRight />
              </NextLink>
            </Button>

            <Drawer.Root open={open} onOpenChange={(e) => setOpen(e.open)} placement="end" size="sm">
              <Drawer.Trigger asChild>
                <IconButton
                  aria-label="Open menu"
                  variant="ghost"
                  color="heading"
                  display={{ base: "inline-flex", lg: "none" }}
                  rounded="full"
                >
                  <MenuIcon />
                </IconButton>
              </Drawer.Trigger>
              <Portal>
                <Drawer.Backdrop />
                <Drawer.Positioner>
                  <Drawer.Content bg="bg">
                    <Drawer.Header>
                      <Logo variant="plain" height="44px" />
                    </Drawer.Header>
                    <Drawer.Body>
                      <Stack as="nav" aria-label="Mobile" gap={1}>
                        <Flex align="center" justify="space-between">
                          <Link
                            asChild
                            py={3}
                            fontSize="xl"
                            fontFamily="heading"
                            fontWeight="600"
                            color={isActive("/services") ? "brand.cyan" : "heading"}
                          >
                            <NextLink href="/services">Services</NextLink>
                          </Link>
                          <IconButton
                            aria-label={servicesOpen ? "Hide service categories" : "Show service categories"}
                            aria-expanded={servicesOpen}
                            aria-controls="mobile-services"
                            variant="ghost"
                            rounded="full"
                            color="heading"
                            onClick={() => setServicesOpen((v) => !v)}
                          >
                            <ChevronDown
                              style={{ transform: servicesOpen ? "rotate(180deg)" : undefined, transition: "transform 0.2s" }}
                            />
                          </IconButton>
                        </Flex>
                        {servicesOpen && (
                          <Stack id="mobile-services" gap={0} pl={3} mb={2} borderLeftWidth="2px" borderColor="line">
                            {services.map((s) => (
                              <Link
                                key={s.slug}
                                asChild
                                py={2.5}
                                pl={3}
                                fontWeight="600"
                                color={isActive(`/services/${s.slug}`) ? "brand.cyan" : "fg"}
                              >
                                <NextLink href={`/services/${s.slug}`}>{s.title}</NextLink>
                              </Link>
                            ))}
                          </Stack>
                        )}
                        {NAV.filter((n) => n.href !== "/services").map((item) => (
                          <Link
                            key={item.href}
                            asChild
                            py={3}
                            fontSize="xl"
                            fontFamily="heading"
                            fontWeight="600"
                            color={isActive(item.href) ? "brand.cyan" : "heading"}
                          >
                            <NextLink href={item.href}>{item.label}</NextLink>
                          </Link>
                        ))}
                      </Stack>
                    </Drawer.Body>
                    <Drawer.Footer>
                      <Button asChild colorPalette="brand" rounded="full" w="full" size="lg">
                        <NextLink href="/contact">Get a quote</NextLink>
                      </Button>
                    </Drawer.Footer>
                    <Drawer.CloseTrigger asChild>
                      <CloseButton size="sm" />
                    </Drawer.CloseTrigger>
                  </Drawer.Content>
                </Drawer.Positioner>
              </Portal>
            </Drawer.Root>
          </HStack>
        </Flex>
      </Container>
    </Box>
  );
}
