"use client";

import { Button, Field, Input, InputGroup, Stack, Text } from "@chakra-ui/react";
import { Eye, EyeOff, KeyRound, LogIn, LogOut, Send } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  changePasswordAction,
  forgotPasswordAction,
  portalLoginAction,
  portalLogoutAction,
  setPasswordAction,
  type PortalState,
} from "@/app/portal/actions";
import { PASSWORD_HINT } from "@/lib/portal";

const initial: PortalState = {};

function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" colorPalette="brand" size="lg" rounded="full" loading={pending}>
      {children}
    </Button>
  );
}

export function PortalMessage({ state }: { state: PortalState }) {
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

function PasswordInput({ name, autoComplete, label }: { name: string; autoComplete: string; label: string }) {
  const [show, setShow] = useState(false);
  return (
    <Field.Root required>
      <Field.Label>{label}</Field.Label>
      <InputGroup
        endElement={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </Button>
        }
      >
        <Input size="lg" name={name} type={show ? "text" : "password"} autoComplete={autoComplete} required maxLength={72} />
      </InputGroup>
    </Field.Root>
  );
}

export function PortalLoginForm() {
  const [state, action] = useActionState(portalLoginAction, initial);
  return (
    <form action={action}>
      <Stack gap={4}>
        <Field.Root required>
          <Field.Label>Email</Field.Label>
          <Input size="lg" name="email" type="email" autoComplete="username" required />
        </Field.Root>
        <PasswordInput name="password" autoComplete="current-password" label="Password" />
        <PortalMessage state={state} />
        <Submit>
          <LogIn size={18} /> Sign in
        </Submit>
      </Stack>
    </form>
  );
}

export function SetPasswordForm({
  link,
  token,
  email,
  submitLabel,
}: {
  link: string;
  token: string;
  email: string;
  submitLabel: string;
}) {
  const [state, action] = useActionState(setPasswordAction, initial);
  return (
    <form action={action}>
      <input type="hidden" name="link" value={link} />
      <input type="hidden" name="token" value={token} />
      <Stack gap={4}>
        {/* Lets password managers save the login against the right email. */}
        <Field.Root>
          <Field.Label>Email</Field.Label>
          <Input size="lg" name="username" type="email" autoComplete="username" value={email} readOnly />
        </Field.Root>
        <PasswordInput name="password" autoComplete="new-password" label="New password" />
        <Text fontSize="xs" color="fg.muted" mt={-2}>
          {PASSWORD_HINT}
        </Text>
        <PasswordInput name="confirm" autoComplete="new-password" label="Confirm password" />
        <PortalMessage state={state} />
        <Submit>
          <KeyRound size={18} /> {submitLabel}
        </Submit>
      </Stack>
    </form>
  );
}

export function ChangePasswordForm({ email }: { email: string }) {
  const [state, action] = useActionState(changePasswordAction, initial);
  return (
    <form action={action}>
      <Stack gap={4} maxW="md">
        {/* Lets password managers update the saved login for the right email. */}
        <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
        <PasswordInput name="current" autoComplete="current-password" label="Current password" />
        <PasswordInput name="password" autoComplete="new-password" label="New password" />
        <Text fontSize="xs" color="fg.muted" mt={-2}>
          {PASSWORD_HINT}
        </Text>
        <PasswordInput name="confirm" autoComplete="new-password" label="Confirm new password" />
        <PortalMessage state={state} />
        <Submit>
          <KeyRound size={18} /> Change password
        </Submit>
      </Stack>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPasswordAction, initial);
  return (
    <form action={action}>
      <Stack gap={4}>
        <Field.Root required>
          <Field.Label>Email</Field.Label>
          <Input size="lg" name="email" type="email" autoComplete="username" required />
        </Field.Root>
        <PortalMessage state={state} />
        {!state.message && (
          <Submit>
            <Send size={18} /> Request a reset link
          </Submit>
        )}
      </Stack>
    </form>
  );
}

export function PortalLogoutButton() {
  return (
    <form action={portalLogoutAction}>
      <Button type="submit" size="sm" variant="outline" colorPalette="brand" rounded="full">
        <LogOut size={16} /> Sign out
      </Button>
    </form>
  );
}
