"use client";

import {
  Box,
  Button,
  Field,
  Flex,
  HStack,
  IconButton,
  Input,
  NativeSelect,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react";
import { Plus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { saveQuotationAction } from "@/app/admin/actions";
import { amountOnly, type Currency } from "@/lib/format";

export type BuilderLine = { description: string; quantity: string; unit_price: string };

export type BuilderInitial = {
  id?: string;
  enquiry_id?: string | null;
  customer_id: string;
  currency: Currency;
  title: string;
  valid_until: string;
  discount_type: "none" | "percent" | "amount";
  discount_value: string;
  notes: string;
  terms: string;
  items: BuilderLine[];
};

const blank: BuilderLine = { description: "", quantity: "1", unit_price: "" };

// Same rounding as save_quotation() in the database: UGX whole shillings, USD cents.
const round = (v: number, c: Currency) => (c === "UGX" ? Math.round(v) : Math.round(v * 100) / 100);
const num = (s: string) => {
  const v = Number(String(s).replace(/,/g, ""));
  return Number.isFinite(v) ? v : 0;
};

export function QuotationBuilder({ initial, defaultTerms }: { initial: BuilderInitial; defaultTerms: string }) {
  const router = useRouter();
  const [v, setV] = useState<BuilderInitial>({ ...initial, items: initial.items.length ? initial.items : [blank] });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, start] = useTransition();

  const set = <K extends keyof BuilderInitial>(key: K, value: BuilderInitial[K]) => {
    setSaved("");
    setV((prev) => ({ ...prev, [key]: value }));
  };
  const setLine = (i: number, patch: Partial<BuilderLine>) =>
    set(
      "items",
      v.items.map((l, k) => (k === i ? { ...l, ...patch } : l)),
    );

  const totals = useMemo(() => {
    const lines = v.items.map((l) => round(num(l.quantity) * num(l.unit_price), v.currency));
    const subtotal = lines.reduce((a, b) => a + b, 0);
    const dv = num(v.discount_value);
    const discount =
      v.discount_type === "percent"
        ? round((subtotal * Math.min(dv, 100)) / 100, v.currency)
        : v.discount_type === "amount"
          ? Math.min(dv, subtotal)
          : 0;
    return { lines, subtotal, discount, total: subtotal - discount };
  }, [v]);

  const save = () => {
    setError("");
    setSaved("");
    const items = v.items.filter((l) => l.description.trim() || num(l.unit_price) > 0);
    start(async () => {
      const result = await saveQuotationAction({
        ...v,
        id: v.id ?? "",
        enquiry_id: v.enquiry_id ?? "",
        discount_value: v.discount_type === "none" ? 0 : num(v.discount_value),
        items: items.map((l) => ({
          description: l.description,
          quantity: num(l.quantity),
          unit_price: num(l.unit_price),
        })),
      });
      if (result.error) return setError(result.error);
      if (!v.id && result.id) {
        router.push(`/admin/quotations/${result.id}`);
        return;
      }
      setSaved("Draft saved.");
      router.refresh();
    });
  };

  return (
    <Stack gap={6}>
      <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
        <Field.Root gridColumn={{ md: "span 3" }}>
          <Field.Label>Title (shown on the PDF)</Field.Label>
          <Input
            value={v.title}
            onChange={(e) => set("title", e.target.value)}
            maxLength={160}
            placeholder="e.g. Branded roll-up banners for the trade fair"
          />
        </Field.Root>
        <Field.Root>
          <Field.Label>Currency</Field.Label>
          <NativeSelect.Root>
            <NativeSelect.Field value={v.currency} onChange={(e) => set("currency", e.target.value as Currency)}>
              <option value="UGX">UGX: Uganda shillings</option>
              <option value="USD">USD: US dollars</option>
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
          <Field.HelperText>Amounts are never converted between currencies.</Field.HelperText>
        </Field.Root>
        <Field.Root>
          <Field.Label>Valid until</Field.Label>
          <Input type="date" value={v.valid_until} onChange={(e) => set("valid_until", e.target.value)} required />
        </Field.Root>
      </SimpleGrid>

      <Box>
        <Text fontWeight="600" color="heading" mb={2}>
          Line items
        </Text>
        <Stack gap={3}>
          <Flex
            gap={3}
            display={{ base: "none", md: "flex" }}
            fontSize="xs"
            color="fg.muted"
            fontWeight="600"
            textTransform="uppercase"
            letterSpacing="0.05em"
          >
            <Box flex="1">Description</Box>
            <Box w="90px">Qty</Box>
            <Box w="150px">Unit price ({v.currency})</Box>
            <Box w="140px" textAlign="end">
              Amount
            </Box>
            <Box w="40px" />
          </Flex>
          {v.items.map((l, i) => (
            <Flex
              key={i}
              gap={3}
              align={{ base: "stretch", md: "flex-start" }}
              direction={{ base: "column", md: "row" }}
              p={{ base: 3, md: 0 }}
              bg={{ base: "surface.mist", md: "transparent" }}
              rounded="lg"
            >
              <Textarea
                flex="1"
                rows={2}
                value={l.description}
                onChange={(e) => setLine(i, { description: e.target.value })}
                placeholder="What is being supplied"
                maxLength={500}
                aria-label={`Line ${i + 1} description`}
              />
              <HStack gap={3} align="flex-start">
                <Input
                  w={{ base: "80px", md: "90px" }}
                  inputMode="decimal"
                  value={l.quantity}
                  onChange={(e) => setLine(i, { quantity: e.target.value })}
                  aria-label={`Line ${i + 1} quantity`}
                />
                <Input
                  w={{ base: "full", md: "150px" }}
                  inputMode="decimal"
                  value={l.unit_price}
                  onChange={(e) => setLine(i, { unit_price: e.target.value })}
                  placeholder={v.currency === "UGX" ? "e.g. 25000" : "e.g. 120.00"}
                  aria-label={`Line ${i + 1} unit price`}
                />
                <Text
                  w={{ base: "auto", md: "140px" }}
                  minW="100px"
                  textAlign="end"
                  pt={2}
                  fontWeight="600"
                  color="ink"
                  whiteSpace="nowrap"
                >
                  {amountOnly(totals.lines[i] ?? 0, v.currency)}
                </Text>
                <IconButton
                  aria-label={`Remove line ${i + 1}`}
                  variant="ghost"
                  colorPalette="red"
                  size="sm"
                  disabled={v.items.length === 1}
                  onClick={() =>
                    set(
                      "items",
                      v.items.filter((_, k) => k !== i),
                    )
                  }
                >
                  <Trash2 size={16} />
                </IconButton>
              </HStack>
            </Flex>
          ))}
          <Box>
            <Button
              variant="outline"
              size="sm"
              colorPalette="brand"
              onClick={() => set("items", [...v.items, { ...blank }])}
              disabled={v.items.length >= 50}
            >
              <Plus size={16} /> Add line
            </Button>
          </Box>
        </Stack>
      </Box>

      <Flex gap={6} direction={{ base: "column", md: "row" }} justify="space-between" align={{ md: "flex-start" }}>
        <SimpleGrid columns={2} gap={3} maxW={{ md: "sm" }}>
          <Field.Root>
            <Field.Label>Discount</Field.Label>
            <NativeSelect.Root>
              <NativeSelect.Field
                value={v.discount_type}
                onChange={(e) => set("discount_type", e.target.value as BuilderInitial["discount_type"])}
              >
                <option value="none">No discount</option>
                <option value="percent">Percentage (%)</option>
                <option value="amount">Fixed amount ({v.currency})</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Field.Root>
          {v.discount_type !== "none" && (
            <Field.Root>
              <Field.Label>{v.discount_type === "percent" ? "Percent" : `Amount (${v.currency})`}</Field.Label>
              <Input
                inputMode="decimal"
                value={v.discount_value}
                onChange={(e) => set("discount_value", e.target.value)}
              />
            </Field.Root>
          )}
        </SimpleGrid>
        <Box minW={{ md: "300px" }} bg="surface.mist" rounded="xl" p={4}>
          <Flex justify="space-between" color="fg.muted">
            <Text>Subtotal</Text>
            <Text>
              {v.currency} {amountOnly(totals.subtotal, v.currency)}
            </Text>
          </Flex>
          {totals.discount > 0 && (
            <Flex justify="space-between" color="fg.muted" mt={1}>
              <Text>Discount</Text>
              <Text>
                − {v.currency} {amountOnly(totals.discount, v.currency)}
              </Text>
            </Flex>
          )}
          <Flex
            justify="space-between"
            mt={2}
            pt={2}
            borderTopWidth="1px"
            borderColor="line"
            fontWeight="700"
            fontSize="lg"
            color="heading"
          >
            <Text>Total</Text>
            <Text>
              {v.currency} {amountOnly(totals.total, v.currency)}
            </Text>
          </Flex>
          <Text fontSize="xs" color="fg.muted" mt={2}>
            No VAT is added. The database recalculates these figures when you save.
          </Text>
        </Box>
      </Flex>

      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
        <Field.Root>
          <Field.Label>Notes for the customer (optional)</Field.Label>
          <Textarea
            rows={5}
            value={v.notes}
            onChange={(e) => set("notes", e.target.value)}
            maxLength={3000}
            placeholder="e.g. Artwork to be supplied as print-ready PDF."
          />
        </Field.Root>
        <Field.Root>
          <Field.Label>Terms &amp; conditions</Field.Label>
          <Textarea
            rows={5}
            value={v.terms}
            onChange={(e) => set("terms", e.target.value)}
            maxLength={5000}
            placeholder={defaultTerms || "Set default terms under Settings."}
          />
          <Field.HelperText>
            Leave empty to use the default terms from Settings. The terms are saved with the quotation when it is
            issued and cannot change afterwards.
          </Field.HelperText>
        </Field.Root>
      </SimpleGrid>

      <HStack gap={3} flexWrap="wrap">
        <Button colorPalette="brand" onClick={save} loading={pending}>
          <Save size={16} /> {v.id ? "Save draft" : "Create draft"}
        </Button>
        {error && (
          <Text role="alert" color="red.600" fontSize="sm" fontWeight="500">
            {error}
          </Text>
        )}
        {saved && (
          <Text role="status" color="green.700" fontSize="sm" fontWeight="500">
            {saved}
          </Text>
        )}
      </HStack>
    </Stack>
  );
}
