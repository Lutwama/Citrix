import { Badge, Box, Flex, Heading, HStack, Link, Stack, Text, type BoxProps } from "@chakra-ui/react";
import NextLink from "next/link";
import type { ReactNode } from "react";
import { PRIORITIES, statusLabel } from "@/lib/enquiry";

// Building blocks shared by the admin pages.

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <Flex
      justify="space-between"
      align={{ base: "flex-start", md: "center" }}
      gap={4}
      mb={6}
      direction={{ base: "column", md: "row" }}
    >
      <Box>
        <Heading as="h1" fontFamily="heading" fontSize={{ base: "2xl", md: "3xl" }} color="heading" lineHeight="1.15">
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
  );
}

export function Panel({
  title,
  actions,
  children,
  ...rest
}: { title?: string; actions?: ReactNode; children: ReactNode } & BoxProps) {
  return (
    <Box bg="surface" borderWidth="1px" borderColor="line" rounded="2xl" p={{ base: 4, md: 6 }} {...rest}>
      {(title || actions) && (
        <Flex justify="space-between" align="center" mb={4} gap={3}>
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

const STATUS_COLOURS: Record<string, string> = {
  new: "blue",
  under_review: "purple",
  awaiting_info: "orange",
  quotation_prepared: "cyan",
  quotation_sent: "teal",
  approved: "green",
  in_progress: "yellow",
  completed: "green",
  declined: "red",
  cancelled: "gray",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      colorPalette={STATUS_COLOURS[status] ?? "gray"}
      variant={status === "completed" ? "solid" : "subtle"}
      rounded="full"
      px={2.5}
    >
      {statusLabel(status)}
    </Badge>
  );
}

const PRIORITY_COLOURS: Record<string, string> = { low: "gray", normal: "blue", high: "orange", urgent: "red" };

export function PriorityBadge({ priority }: { priority: string }) {
  const label = PRIORITIES.find((p) => p.value === priority)?.label ?? priority;
  return (
    <Badge
      colorPalette={PRIORITY_COLOURS[priority] ?? "gray"}
      variant={priority === "urgent" ? "solid" : "outline"}
      rounded="full"
      px={2.5}
    >
      {label}
    </Badge>
  );
}

const QUOTE_COLOURS: Record<string, string> = { draft: "gray", issued: "blue", accepted: "green", rejected: "red" };

export function QuoteStatusBadge({ status }: { status: string }) {
  return (
    <Badge
      colorPalette={QUOTE_COLOURS[status] ?? "gray"}
      variant="subtle"
      rounded="full"
      px={2.5}
      textTransform="capitalize"
    >
      {status}
    </Badge>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Stack align="center" textAlign="center" py={10} px={4} gap={2} color="fg.muted">
      <Text fontWeight="600" color="ink">
        {title}
      </Text>
      {children && <Text maxW="md">{children}</Text>}
    </Stack>
  );
}

export function StatTile({
  label,
  value,
  href,
  tone = "default",
}: {
  label: string;
  value: number | string;
  href?: string;
  tone?: "default" | "alert";
}) {
  const inner = (
    <Box
      bg="surface"
      borderWidth="1px"
      borderColor={tone === "alert" ? "orange.300" : "line"}
      rounded="2xl"
      p={5}
      h="full"
      transition="all 0.15s"
      _hover={href ? { borderColor: "brand.400", transform: "translateY(-1px)" } : undefined}
    >
      <Text fontSize="sm" color="fg.muted">
        {label}
      </Text>
      <Text
        fontFamily="heading"
        fontWeight="700"
        fontSize="3xl"
        color={tone === "alert" ? "orange.600" : "heading"}
        lineHeight="1.2"
        mt={1}
      >
        {value}
      </Text>
    </Box>
  );
  return href ? (
    <NextLink href={href} style={{ display: "block", height: "100%" }}>
      {inner}
    </NextLink>
  ) : (
    inner
  );
}

/** Previous / next links that keep the current filters. */
export function Pager({
  page,
  total,
  perPage,
  params,
  basePath,
}: {
  page: number;
  total: number;
  perPage: number;
  params: Record<string, string | undefined>;
  basePath: string;
}) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "page") q.set(k, v);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const link = (p: number, label: string, disabled: boolean) =>
    disabled ? (
      <Text as="span" px={3} py={1.5} color="fg.subtle">
        {label}
      </Text>
    ) : (
      <NextLink href={href(p)}>
        <Text
          as="span"
          px={3}
          py={1.5}
          rounded="md"
          borderWidth="1px"
          borderColor="line"
          color="heading"
          _hover={{ bg: "surface.mist" }}
        >
          {label}
        </Text>
      </NextLink>
    );
  return (
    <HStack justify="space-between" mt={4} fontSize="sm">
      <Text color="fg.muted">
        Page {page} of {pages} · {total} total
      </Text>
      <HStack gap={2}>
        {link(page - 1, "← Previous", page <= 1)}
        {link(page + 1, "Next →", page >= pages)}
      </HStack>
    </HStack>
  );
}

export function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box>
      <Text fontSize="xs" textTransform="uppercase" letterSpacing="0.06em" color="fg.muted" fontWeight="600">
        {label}
      </Text>
      <Box color="ink" mt={0.5} whiteSpace="pre-wrap" wordBreak="break-word">
        {children || "—"}
      </Box>
    </Box>
  );
}

export function TextLink({ href, children, external }: { href: string; children: ReactNode; external?: boolean }) {
  const style = { color: "heading", fontWeight: "600", _hover: { textDecoration: "underline" } } as const;
  if (external) {
    const newTab = href.startsWith("http");
    return (
      <Link href={href} {...style} {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </Link>
    );
  }
  return (
    <Link asChild {...style}>
      <NextLink href={href}>{children}</NextLink>
    </Link>
  );
}

/** Plain-language description of an activity log entry. */
export function describeActivity(action: string, details: Record<string, unknown>) {
  const d = details ?? {};
  switch (action) {
    case "alert_email_sent":
      return "New-enquiry alert emailed to the team";
    case "alert_email_failed":
      return `Team alert email FAILED${d.reason ? `: ${String(d.reason).slice(0, 120)}` : ""}`;
    case "confirmation_email_sent":
      return `Confirmation emailed to ${d.to}`;
    case "confirmation_email_failed":
      return `Confirmation email to the customer FAILED${d.reason ? `: ${String(d.reason).slice(0, 120)}` : ""}`;
    case "quotation_email_failed":
      return `Quotation email FAILED${d.reason ? `: ${String(d.reason).slice(0, 120)}` : ""}`;
    case "customer_created":
      return "Customer record created";
    case "enquiry_submitted":
      return "Enquiry submitted on the website";
    case "status_changed":
      return `Status changed from ${statusLabel(String(d.from))} to ${statusLabel(String(d.to))}`;
    case "priority_changed":
      return `Priority changed from ${d.from} to ${d.to}`;
    case "note_added":
      return "Note added";
    case "follow_up_scheduled":
      return "Follow-up scheduled";
    case "follow_up_done":
      return "Follow-up marked done";
    case "quotation_created":
      return d.number ? `Quotation ${d.number} drafted` : "Quotation drafted";
    case "quotation_updated":
      return "Quotation draft updated";
    case "quotation_issued":
      return `Quotation ${d.number ?? ""} issued${d.terms_saved === true ? " with terms" : d.terms_saved === false ? " without terms" : ""}`;
    case "settings_changed":
      return `Quotation settings changed${d.by ? ` by ${d.by}` : ""}`;
    case "quotation_emailed":
      return `Quotation emailed to ${d.to}`;
    case "quotation_accepted":
      return "Quotation accepted by the customer";
    case "quotation_rejected":
      return "Quotation rejected by the customer";
    case "quotation_draft_deleted":
      return `Draft quotation ${d.number ?? ""} deleted`;
    case "enquiry_flagged_for_review":
      return `Flagged for review: ${String(d.reason ?? "").slice(0, 160)}`;
    case "enquiry_review_cleared":
      return "Review cleared; customer profile left unchanged";
    case "customer_profile_updated":
      return `Customer profile updated from enquiry ${d.from_enquiry ?? ""}`;
    case "portal_invite_created":
      return "Portal invitation link created";
    case "portal_invite_resent":
      return "Portal invitation re-sent (previous link cancelled)";
    case "portal_reset_created":
      return "Portal password reset link created";
    case "portal_invite_accepted":
      return "Portal invitation accepted; password created";
    case "portal_password_reset":
      return "Portal password changed with a reset link";
    case "portal_signed_in":
      return "Signed in to the customer portal";
    case "portal_signed_out":
      return "Signed out of the customer portal";
    case "portal_password_changed":
      return "Changed their customer portal password";
    case "portal_reset_requested":
      return "Customer asked for a portal password reset";
    case "portal_disabled":
      return "Portal access disabled";
    case "portal_enabled":
      return "Portal access re-enabled";
    default:
      return action.replace(/_/g, " ");
  }
}
