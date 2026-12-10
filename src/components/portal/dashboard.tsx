import { Badge, Box, Button, Flex, Heading, HStack, Link, SimpleGrid, Stack, Table, Text } from "@chakra-ui/react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import NextLink from "next/link";
import type { ReactNode } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import { SERVICE_NAMES, type ServiceSlug } from "@/lib/enquiry";
import { fmtDate, money, type Currency } from "@/lib/format";
import { QUOTE_VIEW, requestStatus, type StatusTone } from "@/lib/portal-status";
import type { MyQuoteRow, MyRequestRow } from "@/lib/server/portal-data";
import { whatsappLink } from "@/lib/whatsapp";

// Building blocks for the customer dashboard (Phase 4C). Server components:
// they only render what the portal data module already checked.

export const serviceName = (s: string) => SERVICE_NAMES[s as ServiceSlug] ?? s;

export function PortalPageHeader({
  title,
  description,
  back,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <Stack gap={3} mb={{ base: 5, md: 7 }}>
      {back && (
        <Link asChild color="brand.700" fontSize="sm" fontWeight="600" alignSelf="flex-start" py={2}>
          <NextLink href={back.href}>
            <ChevronLeft size={16} /> {back.label}
          </NextLink>
        </Link>
      )}
      <Flex
        justify="space-between"
        align={{ base: "flex-start", md: "center" }}
        gap={4}
        direction={{ base: "column", md: "row" }}
      >
        <Box minW={0}>
          <Heading
            as="h1"
            fontFamily="heading"
            fontSize={{ base: "2xl", md: "3xl" }}
            color="heading"
            lineHeight="1.2"
            wordBreak="break-word"
          >
            {title}
          </Heading>
          {description && (
            <Text color="fg.muted" mt={1}>
              {description}
            </Text>
          )}
        </Box>
        {actions && (
          <HStack gap={2} flexWrap="wrap">
            {actions}
          </HStack>
        )}
      </Flex>
    </Stack>
  );
}

export function Section({ title, actions, children }: { title?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <Box bg="surface" borderWidth="1px" borderColor="line" rounded="2xl" p={{ base: 4, md: 6 }}>
      {(title || actions) && (
        <Flex justify="space-between" align="center" mb={4} gap={3} wrap="wrap">
          {title && (
            <Heading as="h2" fontFamily="heading" fontSize="lg" color="heading">
              {title}
            </Heading>
          )}
          {actions}
        </Flex>
      )}
      {children}
    </Box>
  );
}

export function StatusPill({ label, tone }: { label: string; tone: StatusTone }) {
  return (
    <Badge colorPalette={tone} variant="subtle" rounded="full" px={2.5} py={0.5} whiteSpace="nowrap">
      {label}
    </Badge>
  );
}

export const RequestStatusPill = ({ status }: { status: string }) => {
  const s = requestStatus(status);
  return <StatusPill label={s.label} tone={s.tone} />;
};

export const QuoteStatusPill = ({ view }: { view: MyQuoteRow["view"] }) => (
  <StatusPill label={QUOTE_VIEW[view].label} tone={QUOTE_VIEW[view].tone} />
);

export function StatCard({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  href?: string;
}) {
  const body = (
    <Stack
      gap={1}
      h="full"
      bg="surface"
      borderWidth="1px"
      borderColor="line"
      rounded="2xl"
      p={{ base: 4, md: 5 }}
      transition="border-color 0.15s"
      _hover={href ? { borderColor: "brand.300" } : undefined}
    >
      <Text fontSize="xs" textTransform="uppercase" letterSpacing="wider" color="fg.muted" fontWeight="600">
        {label}
      </Text>
      <Text fontFamily="heading" fontSize={{ base: "2xl", md: "3xl" }} fontWeight="700" color="heading" lineHeight="1.1">
        {value}
      </Text>
      {hint && (
        <Text fontSize="sm" color="fg.muted">
          {hint}
        </Text>
      )}
    </Stack>
  );
  return href ? (
    <NextLink href={href} style={{ display: "block", height: "100%" }}>
      {body}
    </NextLink>
  ) : (
    body
  );
}

/** One amount per currency, side by side. Never added together or converted. */
export function MoneyByCurrency({ amounts }: { amounts: Partial<Record<Currency, number>> }) {
  const entries = (Object.entries(amounts) as [Currency, number][]).filter(([, v]) => v > 0);
  if (!entries.length) return null;
  return (
    <Text as="span" fontWeight="600" color="ink">
      {entries.map(([c, v]) => money(v, c)).join(" · ")}
    </Text>
  );
}

export function PortalEmpty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <Stack align="center" textAlign="center" py={{ base: 8, md: 10 }} px={4} gap={3}>
      <Text fontWeight="600" color="ink">
        {title}
      </Text>
      {children && (
        <Text color="fg.muted" maxW="md" fontSize="sm">
          {children}
        </Text>
      )}
      {action}
    </Stack>
  );
}

export function WhatsAppButton({
  number,
  message,
  children,
  variant = "solid",
}: {
  number: string;
  message: string;
  children: ReactNode;
  variant?: "solid" | "outline";
}) {
  const solid = variant === "solid";
  return (
    <Button
      asChild
      size="md"
      rounded="full"
      bg={solid ? "#25D366" : "transparent"}
      color={solid ? "white" : "#128C4A"}
      borderWidth={solid ? 0 : "1px"}
      borderColor="#25D366"
      _hover={{ bg: solid ? "#1EBE5A" : "green.50" }}
    >
      <a href={whatsappLink(number, message)} target="_blank" rel="noopener noreferrer">
        <FaWhatsapp /> {children}
      </a>
    </Button>
  );
}

export function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box minW={0}>
      <Text fontSize="xs" textTransform="uppercase" letterSpacing="wider" color="fg.muted" fontWeight="600">
        {label}
      </Text>
      <Box color="ink" mt={1} wordBreak="break-word">
        {children}
      </Box>
    </Box>
  );
}

function RefLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link asChild color="brand.700" fontWeight="600" whiteSpace="nowrap">
      <NextLink href={href}>{children}</NextLink>
    </Link>
  );
}

/** Requests: a table on wider screens, cards on phones. */
export function RequestList({ items }: { items: MyRequestRow[] }) {
  return (
    <>
      <Box display={{ base: "none", md: "block" }}>
        <Table.Root size="sm">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader>Reference</Table.ColumnHeader>
              <Table.ColumnHeader>Service</Table.ColumnHeader>
              <Table.ColumnHeader>Submitted</Table.ColumnHeader>
              <Table.ColumnHeader>Status</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {items.map((r) => (
              <Table.Row key={r.reference}>
                <Table.Cell>
                  <RefLink href={`/portal/requests/${r.reference}`}>{r.reference}</RefLink>
                </Table.Cell>
                <Table.Cell>{serviceName(r.service)}</Table.Cell>
                <Table.Cell whiteSpace="nowrap">{fmtDate(r.created_at)}</Table.Cell>
                <Table.Cell>
                  <RequestStatusPill status={r.status} />
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Box>
      <Stack gap={3} display={{ base: "flex", md: "none" }}>
        {items.map((r) => (
          <NextLink key={r.reference} href={`/portal/requests/${r.reference}`}>
            <Stack gap={2} borderWidth="1px" borderColor="line" rounded="xl" p={4} bg="surface">
              <Flex justify="space-between" align="center" gap={2} wrap="wrap">
                <Text color="brand.700" fontWeight="600">
                  {r.reference}
                </Text>
                <RequestStatusPill status={r.status} />
              </Flex>
              <Text color="ink" fontSize="sm">
                {serviceName(r.service)}
              </Text>
              <Text color="fg.muted" fontSize="xs">
                Submitted {fmtDate(r.created_at)}
              </Text>
            </Stack>
          </NextLink>
        ))}
      </Stack>
    </>
  );
}

/** Quotations: a table on wider screens, cards on phones. Each total in its own currency. */
export function QuotationList({ items }: { items: MyQuoteRow[] }) {
  return (
    <>
      <Box display={{ base: "none", md: "block" }}>
        <Table.Root size="sm">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader>Quotation</Table.ColumnHeader>
              <Table.ColumnHeader>Issued</Table.ColumnHeader>
              <Table.ColumnHeader>Valid until</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">Total</Table.ColumnHeader>
              <Table.ColumnHeader>Status</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {items.map((q) => (
              <Table.Row key={q.number}>
                <Table.Cell>
                  <RefLink href={`/portal/quotations/${q.number}`}>{q.number}</RefLink>
                  {q.title && (
                    <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                      {q.title}
                    </Text>
                  )}
                </Table.Cell>
                <Table.Cell whiteSpace="nowrap">{fmtDate(q.issueDate)}</Table.Cell>
                <Table.Cell whiteSpace="nowrap">{fmtDate(q.validUntil)}</Table.Cell>
                <Table.Cell textAlign="end" whiteSpace="nowrap" fontWeight="600" color="ink">
                  {money(q.total, q.currency)}
                </Table.Cell>
                <Table.Cell>
                  <QuoteStatusPill view={q.view} />
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Box>
      <Stack gap={3} display={{ base: "flex", md: "none" }}>
        {items.map((q) => (
          <NextLink key={q.number} href={`/portal/quotations/${q.number}`}>
            <Stack gap={2} borderWidth="1px" borderColor="line" rounded="xl" p={4} bg="surface">
              <Flex justify="space-between" align="center" gap={2} wrap="wrap">
                <Text color="brand.700" fontWeight="600">
                  {q.number}
                </Text>
                <QuoteStatusPill view={q.view} />
              </Flex>
              {q.title && (
                <Text color="ink" fontSize="sm">
                  {q.title}
                </Text>
              )}
              <Flex justify="space-between" align="baseline" gap={2} wrap="wrap">
                <Text color="fg.muted" fontSize="xs">
                  Issued {fmtDate(q.issueDate)} · valid until {fmtDate(q.validUntil)}
                </Text>
                <Text fontWeight="700" color="ink">
                  {money(q.total, q.currency)}
                </Text>
              </Flex>
            </Stack>
          </NextLink>
        ))}
      </Stack>
    </>
  );
}

export function ViewAllLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link asChild color="brand.700" fontSize="sm" fontWeight="600" py={2}>
      <NextLink href={href}>
        {children} <ArrowRight size={14} />
      </NextLink>
    </Link>
  );
}

export function PortalPager({ page, total, perPage, basePath }: { page: number; total: number; perPage: number; basePath: string }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages <= 1) return null;
  const href = (p: number) => (p <= 1 ? basePath : `${basePath}?page=${p}`);
  return (
    <Flex justify="space-between" align="center" mt={5} gap={3}>
      <Text fontSize="sm" color="fg.muted">
        Page {page} of {pages}
      </Text>
      <HStack gap={2}>
        {page > 1 && (
          <Button asChild size="sm" variant="outline" rounded="full">
            <NextLink href={href(page - 1)}>
              <ChevronLeft size={16} /> Newer
            </NextLink>
          </Button>
        )}
        {page < pages && (
          <Button asChild size="sm" variant="outline" rounded="full">
            <NextLink href={href(page + 1)}>
              Older <ChevronRight size={16} />
            </NextLink>
          </Button>
        )}
      </HStack>
    </Flex>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return (
    <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={{ base: 3, md: 4 }}>
      {children}
    </SimpleGrid>
  );
}
