"use client";

import { Badge, Box, Button, Flex, Input, Stack, Text } from "@chakra-ui/react";
import { Ban, Check, Copy, KeyRound, RotateCw, Send, ShieldCheck } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { FaWhatsapp } from "react-icons/fa6";
import { portalAccessAction, portalLinkAction, type ActionState, type PortalLinkState } from "@/app/admin/actions";
import { ActionMessage } from "@/components/admin/forms";
import { isDue } from "@/lib/format";
import type { PortalAccount, PortalLink } from "@/lib/server/admin-data";

// Portal access controls on the customer page. The generated link is shown
// once, here, for the administrator to copy or send on WhatsApp; it is not
// stored anywhere.

const fmt = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", {
        timeZone: "Africa/Kampala",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const STATUS = {
  none: { label: "No access", palette: "gray" },
  invited: { label: "Invited", palette: "orange" },
  active: { label: "Active", palette: "green" },
  disabled: { label: "Disabled", palette: "red" },
} as const;

function Submit({ children, ...rest }: { children: React.ReactNode } & React.ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" loading={pending} {...rest}>
      {children}
    </Button>
  );
}

function LinkResult({ state }: { state: PortalLinkState }) {
  const [copied, setCopied] = useState(false);
  if (!state.link) return null;
  return (
    <Box bg="surface.mist" rounded="lg" p={3} borderWidth="1px" borderColor="line">
      <Text fontSize="xs" color="fg.muted" mb={2}>
        Shown once. Expires {fmt(state.expires ?? null)} (Kampala time). Anyone with this link can set the password, so
        send it only to the customer.
      </Text>
      <Input value={state.link} readOnly size="sm" fontFamily="mono" fontSize="xs" onFocus={(e) => e.target.select()} />
      <Flex gap={2} mt={2} wrap="wrap">
        <Button
          size="sm"
          variant="outline"
          colorPalette="brand"
          onClick={async () => {
            await navigator.clipboard.writeText(state.link ?? "");
            setCopied(true);
          }}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy link"}
        </Button>
        {state.whatsapp && (
          <Button asChild size="sm" bg="#25D366" color="white" _hover={{ bg: "#1EBE5A" }}>
            <a href={state.whatsapp} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp /> Share on WhatsApp
            </a>
          </Button>
        )}
      </Flex>
    </Box>
  );
}

export function PortalAccessPanel({
  customerId,
  account,
  links,
  blockedReason,
}: {
  customerId: string;
  account: PortalAccount | null;
  links: PortalLink[];
  blockedReason?: string;
}) {
  const [linkState, linkAction] = useActionState(portalLinkAction, {} as PortalLinkState);
  const [confirming, setConfirming] = useState(false);
  // Close the "Confirm: disable" step once the action has run, so it does not
  // reappear after access is re-enabled.
  const [accessState, accessAction] = useActionState(async (prev: ActionState, form: FormData) => {
    const result = await portalAccessAction(prev, form);
    setConfirming(false);
    return result;
  }, {} as ActionState);
  const status = account?.status ?? "none";
  const s = STATUS[status];
  const pending = links.find((l) => l.status === "pending" && !isDue(l.expires_at));
  // Show a just-created link only while it is still the one waiting to be
  // used: once it is cancelled (new link, access disabled) or used, hide it.
  const showLink = Boolean(linkState.link && pending && pending.id === linkState.linkId);

  return (
    <Stack gap={4}>
      <Flex align="center" gap={2} wrap="wrap">
        <Badge colorPalette={s.palette} variant="subtle">
          {s.label}
        </Badge>
        {account && (
          <Text fontSize="xs" color="fg.muted">
            Invited {fmt(account.invited_at)}
            {account.activated_at && ` · active since ${fmt(account.activated_at)}`}
            {account.last_sign_in_at && ` · last sign-in ${fmt(account.last_sign_in_at)}`}
          </Text>
        )}
      </Flex>

      {pending && !showLink && (
        <Text fontSize="sm" color="fg.muted">
          A {pending.kind === "invite" ? "invitation" : "password reset"} link is waiting to be used (expires{" "}
          {fmt(pending.expires_at)}). Creating a new one cancels it.
        </Text>
      )}

      {blockedReason ? (
        <Text fontSize="sm" color="orange.700">
          {blockedReason}
        </Text>
      ) : (
        <Flex gap={2} wrap="wrap">
          {(status === "none" || status === "invited") && (
            <form action={linkAction}>
              <input type="hidden" name="customer_id" value={customerId} />
              <input type="hidden" name="kind" value="invite" />
              <Submit colorPalette="brand">
                {status === "none" ? <Send size={14} /> : <RotateCw size={14} />}
                {status === "none" ? "Create invitation" : "Resend invitation"}
              </Submit>
            </form>
          )}
          {status === "active" && (
            <form action={linkAction}>
              <input type="hidden" name="customer_id" value={customerId} />
              <input type="hidden" name="kind" value="reset" />
              <Submit colorPalette="brand" variant="outline">
                <KeyRound size={14} /> Send password reset link
              </Submit>
            </form>
          )}
          {account && status !== "disabled" && !confirming && (
            <Button size="sm" colorPalette="red" variant="outline" onClick={() => setConfirming(true)}>
              <Ban size={14} /> Disable access
            </Button>
          )}
          {account && status !== "disabled" && confirming && (
            <form action={accessAction}>
              <input type="hidden" name="customer_id" value={customerId} />
              <input type="hidden" name="enabled" value="false" />
              <Flex gap={2} align="center" wrap="wrap">
                <Submit colorPalette="red">
                  <Ban size={14} /> Confirm: disable and sign out
                </Submit>
                <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
              </Flex>
            </form>
          )}
          {status === "disabled" && (
            <form action={accessAction}>
              <input type="hidden" name="customer_id" value={customerId} />
              <input type="hidden" name="enabled" value="true" />
              <Submit colorPalette="brand" variant="outline">
                <ShieldCheck size={14} /> Re-enable access
              </Submit>
            </form>
          )}
        </Flex>
      )}

      {showLink && <ActionMessage state={linkState} />}
      {showLink && <LinkResult key={linkState.linkId} state={linkState} />}
      {!showLink && linkState.error && <ActionMessage state={linkState} />}
      <ActionMessage state={accessState} />
    </Stack>
  );
}
