"use client";

import { Box, Button, Field, HStack, Input, NativeSelect, SimpleGrid, Stack, Text, Textarea } from "@chakra-ui/react";
import { Check, LogIn } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import {
  addFollowUpAction,
  addNoteAction,
  issueQuotationAction,
  loginAction,
  respondQuotationAction,
  reviewEnquiryAction,
  saveSettingsAction,
  updateEnquiryAction,
  type ActionState,
} from "@/app/admin/actions";
import { PRIORITIES, STATUSES } from "@/lib/enquiry";
import type { EffectiveTerms } from "@/lib/quote-terms";

// Small client forms for the dashboard. Each posts to a server action that
// checks the admin session and validates its input.

const initial: ActionState = {};

function Submit({ children, ...rest }: { children: React.ReactNode } & React.ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" colorPalette="brand" loading={pending} {...rest}>
      {children}
    </Button>
  );
}

export function ActionMessage({ state }: { state: ActionState }) {
  if (state.error)
    return (
      <Text role="alert" color="red.600" fontSize="sm" fontWeight="500">
        {state.error}
      </Text>
    );
  if (state.message)
    return (
      <Text role="status" color="green.700" fontSize="sm" fontWeight="500">
        {state.message}
      </Text>
    );
  return null;
}

/** Clears a form after a successful submit. */
function useResetOnSuccess(state: ActionState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return ref;
}

function Select({
  name,
  defaultValue,
  options,
}: {
  name: string;
  defaultValue?: string;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <NativeSelect.Root>
      <NativeSelect.Field name={name} defaultValue={defaultValue}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </NativeSelect.Field>
      <NativeSelect.Indicator />
    </NativeSelect.Root>
  );
}

// ---------------------------------------------------------------------------

export function LoginForm() {
  const [state, action] = useActionState(loginAction, initial);
  return (
    <form action={action}>
      <Stack gap={4}>
        <Field.Root required>
          <Field.Label>Email</Field.Label>
          <Input name="email" type="email" autoComplete="username" required />
        </Field.Root>
        <Field.Root required>
          <Field.Label>Password</Field.Label>
          <Input name="password" type="password" autoComplete="current-password" required />
        </Field.Root>
        <ActionMessage state={state} />
        <Submit size="lg">
          <LogIn size={18} /> Sign in
        </Submit>
      </Stack>
    </form>
  );
}

export function EnquiryStatusForm({ id, status, priority }: { id: string; status: string; priority: string }) {
  const [state, action] = useActionState(updateEnquiryAction, initial);
  return (
    <form action={action}>
      <Stack gap={3}>
        <input type="hidden" name="id" value={id} />
        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
          <Field.Root>
            <Field.Label>Status</Field.Label>
            <Select name="status" defaultValue={status} options={STATUSES} />
          </Field.Root>
          <Field.Root>
            <Field.Label>Priority</Field.Label>
            <Select name="priority" defaultValue={priority} options={PRIORITIES} />
          </Field.Root>
        </SimpleGrid>
        <HStack justify="space-between" flexWrap="wrap" gap={2}>
          <ActionMessage state={state} />
          <Submit size="sm" ms="auto">
            <Check size={16} /> Update
          </Submit>
        </HStack>
      </Stack>
    </form>
  );
}

export function NoteForm({ enquiryId, customerId }: { enquiryId?: string; customerId?: string }) {
  const [state, action] = useActionState(addNoteAction, initial);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action}>
      <Stack gap={2}>
        <input type="hidden" name="enquiry_id" value={enquiryId ?? ""} />
        <input type="hidden" name="customer_id" value={customerId ?? ""} />
        <Textarea
          name="body"
          rows={3}
          placeholder="Private note: only the team can see this."
          maxLength={5000}
          required
        />
        <HStack justify="space-between" flexWrap="wrap" gap={2}>
          <ActionMessage state={state} />
          <Submit size="sm" ms="auto">
            Add note
          </Submit>
        </HStack>
      </Stack>
    </form>
  );
}

export function FollowUpForm({
  enquiryId,
  customerId,
  defaultDate,
}: {
  enquiryId?: string;
  customerId: string;
  defaultDate: string;
}) {
  const [state, action] = useActionState(addFollowUpAction, initial);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action}>
      <Stack gap={3}>
        <input type="hidden" name="enquiry_id" value={enquiryId ?? ""} />
        <input type="hidden" name="customer_id" value={customerId} />
        <SimpleGrid columns={2} gap={3}>
          <Field.Root required>
            <Field.Label>Date</Field.Label>
            <Input type="date" name="due_date" defaultValue={defaultDate} required />
          </Field.Root>
          <Field.Root>
            <Field.Label>Time</Field.Label>
            <Input type="time" name="due_time" defaultValue="09:00" />
          </Field.Root>
        </SimpleGrid>
        <Field.Root required>
          <Field.Label>What to do</Field.Label>
          <Input name="note" placeholder="e.g. Call to confirm sizes" maxLength={1000} required />
        </Field.Root>
        <HStack justify="space-between" flexWrap="wrap" gap={2}>
          <ActionMessage state={state} />
          <Submit size="sm" ms="auto">
            Schedule
          </Submit>
        </HStack>
      </Stack>
    </form>
  );
}

export function IssueQuotationForm({
  id,
  canEmail,
  emailNote,
  terms,
}: {
  id: string;
  canEmail: boolean;
  emailNote: string;
  terms: EffectiveTerms;
}) {
  const [state, action] = useActionState(issueQuotationAction, initial);
  return (
    <form action={action}>
      <Stack gap={3}>
        <input type="hidden" name="id" value={id} />
        {terms.text ? (
          <Box borderWidth="1px" borderColor="line" rounded="md" p={3}>
            <Text fontSize="xs" textTransform="uppercase" letterSpacing="0.06em" color="fg.muted" fontWeight="600">
              Terms that will be saved
            </Text>
            <Text fontSize="xs" color="fg.muted" mb={1}>
              {terms.source === "own" ? "This quotation's terms" : "Default terms from Settings"}
            </Text>
            <Text fontSize="sm" color="ink" whiteSpace="pre-wrap" maxH="160px" overflowY="auto">
              {terms.text}
            </Text>
          </Box>
        ) : (
          <Box role="status" bg="yellow.50" borderWidth="1px" borderColor="yellow.300" rounded="md" p={3}>
            <Text fontSize="sm" color="yellow.900">
              This quotation has no terms. It will be issued without a Terms section, and terms cannot be added after
              issuing. To add terms, edit the draft or set default terms in Settings.
            </Text>
          </Box>
        )}
        {canEmail ? (
          <HStack as="label" gap={2} fontSize="sm" cursor="pointer">
            <input type="checkbox" name="send_email" defaultChecked />
            <Text as="span">Email the PDF to the customer</Text>
          </HStack>
        ) : (
          <Text fontSize="sm" color="fg.muted">
            {emailNote}
          </Text>
        )}
        <ActionMessage state={state} />
        <Submit>Issue quotation</Submit>
      </Stack>
    </form>
  );
}

export function RespondQuotationForm({ id }: { id: string }) {
  const [state, action] = useActionState(respondQuotationAction, initial);
  return (
    <Stack gap={2}>
      <HStack gap={2} flexWrap="wrap">
        <form action={action}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="response" value="accepted" />
          <Submit colorPalette="green">Mark accepted</Submit>
        </form>
        <form action={action}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="response" value="rejected" />
          <Submit colorPalette="red" variant="outline">
            Mark rejected
          </Submit>
        </form>
      </HStack>
      <ActionMessage state={state} />
    </Stack>
  );
}

export function SettingsForm({ terms, validity }: { terms: string; validity: number }) {
  const [state, action] = useActionState(saveSettingsAction, initial);
  return (
    <form action={action}>
      <Stack gap={4}>
        <Field.Root>
          <Field.Label>Default quotation terms and conditions</Field.Label>
          <Textarea name="quote_terms" defaultValue={terms} rows={8} maxLength={5000} />
          <Field.HelperText>
            Used by quotations without terms of their own, and saved with each quotation when it is issued. Changing
            them later does not change quotations already issued.
          </Field.HelperText>
        </Field.Root>
        <Field.Root maxW="xs">
          <Field.Label>Default validity (days)</Field.Label>
          <Input name="default_validity_days" type="number" min={1} max={365} defaultValue={validity} required />
        </Field.Root>
        <HStack gap={3} flexWrap="wrap">
          <Submit>Save settings</Submit>
          <ActionMessage state={state} />
        </HStack>
      </Stack>
    </form>
  );
}

/** Flagged enquiry (S1): apply the submitted details to the customer, or keep the profile as it is. */
export function ReviewEnquiryForm({ id, canApply }: { id: string; canApply: boolean }) {
  const [state, action] = useActionState(reviewEnquiryAction, initial);
  return (
    <Stack gap={3}>
      <Text fontSize="sm" color="fg.muted">
        Once reviewed, this request (and any quotation issued for it) appears in the customer&apos;s portal if they
        have an account.
      </Text>
      <HStack gap={2} flexWrap="wrap">
        {canApply && (
          <form action={action}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="apply" value="true" />
            <Submit size="sm" variant="outline">
              Update customer profile with these details
            </Submit>
          </form>
        )}
        <form action={action}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="apply" value="false" />
          <Submit size="sm">
            <Check size={14} /> Keep profile, mark reviewed
          </Submit>
        </form>
      </HStack>
      <ActionMessage state={state} />
    </Stack>
  );
}
