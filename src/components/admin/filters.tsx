import { Box, Button, Field, Flex, Input, NativeSelect } from "@chakra-ui/react";
import { Search } from "lucide-react";
import NextLink from "next/link";
import type { ReactNode } from "react";

// Filters are plain GET forms, so every filtered view has its own link and
// works without JavaScript.

export function FilterForm({
  action,
  children,
  clearHref,
}: {
  action: string;
  children: ReactNode;
  clearHref?: string;
}) {
  return (
    <Box as="div" bg="surface" borderWidth="1px" borderColor="line" rounded="2xl" p={4} mb={5}>
      <form action={action} method="get">
        <Flex gap={3} flexWrap="wrap" align="flex-end">
          {children}
          <Flex gap={2}>
            <Button type="submit" colorPalette="brand" size="sm">
              <Search size={16} /> Apply
            </Button>
            {clearHref && (
              <Button asChild variant="ghost" size="sm" colorPalette="brand">
                <NextLink href={clearHref}>Clear</NextLink>
              </Button>
            )}
          </Flex>
        </Flex>
      </form>
    </Box>
  );
}

export function FilterSearch({
  name = "q",
  defaultValue,
  placeholder,
  label = "Search",
}: {
  name?: string;
  defaultValue?: string;
  placeholder: string;
  label?: string;
}) {
  return (
    <Field.Root flex="1 1 220px" maxW="sm">
      <Field.Label fontSize="xs">{label}</Field.Label>
      <Input size="sm" name={name} type="search" defaultValue={defaultValue} placeholder={placeholder} maxLength={80} />
    </Field.Root>
  );
}

export function FilterSelect({
  name,
  label,
  defaultValue,
  options,
  allLabel = "All",
}: {
  name: string;
  label: string;
  defaultValue?: string;
  options: readonly { value: string; label: string }[];
  allLabel?: string;
}) {
  return (
    <Field.Root w="auto" minW="150px">
      <Field.Label fontSize="xs">{label}</Field.Label>
      <NativeSelect.Root size="sm">
        <NativeSelect.Field name={name} defaultValue={defaultValue ?? ""}>
          <option value="">{allLabel}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </Field.Root>
  );
}

export function FilterDate({ name, label, defaultValue }: { name: string; label: string; defaultValue?: string }) {
  return (
    <Field.Root w="auto">
      <Field.Label fontSize="xs">{label}</Field.Label>
      <Input size="sm" type="date" name={name} defaultValue={defaultValue} />
    </Field.Root>
  );
}
