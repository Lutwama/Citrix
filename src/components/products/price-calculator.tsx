"use client";

import { Badge, Box, Button, chakra, Checkbox, Heading, HStack, Input, Stack, Text, Wrap } from "@chakra-ui/react";
import { ArrowRight, Calculator, Info } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import NextLink from "next/link";
import { useMemo, useState } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import {
  describeSelection,
  estimate,
  PRICES_ARE_SAMPLES,
  type PriceRule,
  type PriceSelection,
} from "@/content/pricing";
import { whatsappLink } from "@/lib/whatsapp";

const ugx = (n: number) => `UGX ${n.toLocaleString("en-US")}`;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <chakra.button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      px={3.5}
      py={2}
      rounded="full"
      borderWidth="1.5px"
      borderColor={active ? "brand.blue" : "line"}
      bg={active ? "brand.blue" : "surface"}
      color={active ? "white" : "ink"}
      fontSize="sm"
      fontWeight="600"
      cursor="pointer"
      transition="all 0.15s"
      _hover={{ borderColor: "brand.cyan" }}
      _focusVisible={{ outline: "2px solid", outlineColor: "brand.cyan", outlineOffset: "2px" }}
    >
      {children}
    </chakra.button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box>
      <Text fontWeight="700" fontFamily="heading" color="ink" mb={2}>
        {label}
      </Text>
      {children}
    </Box>
  );
}

export function PriceCalculator({
  rule,
  title,
  service,
  product,
  whatsapp,
}: {
  rule: PriceRule;
  title: string;
  service: string;
  product: string;
  whatsapp: string;
}) {
  const [sel, setSel] = useState<PriceSelection>({
    quantity: rule.quantity.default,
    width: rule.area?.default[0],
    height: rule.area?.default[1],
    choices: rule.options.map(() => 0),
    extras: (rule.extras ?? []).map(() => false),
  });
  const result = useMemo(() => estimate(rule, sel), [rule, sel]);
  const summary = describeSelection(title, rule, sel, result.total);

  const setNumber = (key: "quantity" | "width" | "height", raw: string) => {
    const n = Number(raw);
    if (!Number.isFinite(n)) return;
    setSel((s) => ({ ...s, [key]: n }));
  };
  // Keep typed values in range once the visitor leaves the field.
  const settle = () =>
    setSel((s) => ({
      ...s,
      quantity: clamp(Math.round(s.quantity) || rule.quantity.min, rule.quantity.min, rule.quantity.max),
      ...(rule.area && {
        width: clamp(s.width || rule.area.default[0], 0.1, 50),
        height: clamp(s.height || rule.area.default[1], 0.1, 50),
      }),
    }));

  return (
    <Box rounded="card" borderWidth="1px" borderColor="line" bg="surface" overflow="hidden">
      <HStack justify="space-between" flexWrap="wrap" gap={3} px={{ base: 5, md: 7 }} py={5} bg="surface.mist">
        <HStack gap={3}>
          <Box display="grid" placeItems="center" boxSize={10} rounded="xl" bg="brand.blue" color="white">
            <Calculator size={20} />
          </Box>
          <Heading as="h2" textStyle="h3" color="heading">
            Estimate your price
          </Heading>
        </HStack>
        {PRICES_ARE_SAMPLES && (
          <Badge colorPalette="orange" variant="subtle" rounded="full" px={3}>
            Sample prices
          </Badge>
        )}
      </HStack>

      <Stack gap={6} px={{ base: 5, md: 7 }} py={6}>
        {rule.area && (
          <Field label="Size (metres)">
            <HStack gap={3} maxW="sm">
              <Input
                type="number"
                inputMode="decimal"
                step="0.1"
                min={0.1}
                aria-label="Width in metres"
                value={sel.width ?? ""}
                onChange={(e) => setNumber("width", e.target.value)}
                onBlur={settle}
              />
              <Text color="fg.muted">×</Text>
              <Input
                type="number"
                inputMode="decimal"
                step="0.1"
                min={0.1}
                aria-label="Height in metres"
                value={sel.height ?? ""}
                onChange={(e) => setNumber("height", e.target.value)}
                onBlur={settle}
              />
            </HStack>
            <Text color="fg.muted" fontSize="sm" mt={2}>
              Width × height = {((sel.width ?? 0) * (sel.height ?? 0)).toFixed(2)} m²
            </Text>
          </Field>
        )}

        <Field label={rule.quantity.label}>
          <Wrap gap={2} align="center">
            <Input
              type="number"
              inputMode="numeric"
              min={rule.quantity.min}
              max={rule.quantity.max}
              w="32"
              aria-label={`${rule.quantity.label} (${rule.quantity.unit})`}
              value={sel.quantity}
              onChange={(e) => setNumber("quantity", e.target.value)}
              onBlur={settle}
            />
            {rule.quantity.presets?.map((q) => (
              <Chip key={q} active={sel.quantity === q} onClick={() => setSel((s) => ({ ...s, quantity: q }))}>
                {q.toLocaleString("en-US")}
              </Chip>
            ))}
          </Wrap>
        </Field>

        {rule.options.map((o, i) => (
          <Field key={o.label} label={o.label}>
            <Wrap gap={2}>
              {o.choices.map((c, j) => (
                <Chip
                  key={c.label}
                  active={sel.choices[i] === j}
                  onClick={() => setSel((s) => ({ ...s, choices: s.choices.map((v, k) => (k === i ? j : v)) }))}
                >
                  {c.label}
                </Chip>
              ))}
            </Wrap>
          </Field>
        ))}

        {rule.extras && rule.extras.length > 0 && (
          <Field label="Add-ons">
            <Stack gap={3}>
              {rule.extras.map((e, i) => (
                <Checkbox.Root
                  key={e.label}
                  colorPalette="brand"
                  checked={sel.extras[i]}
                  onCheckedChange={(d) =>
                    setSel((s) => ({ ...s, extras: s.extras.map((v, k) => (k === i ? d.checked === true : v)) }))
                  }
                >
                  <Checkbox.HiddenInput />
                  <Checkbox.Control />
                  <Checkbox.Label color="ink" fontWeight="500">
                    {e.label}{" "}
                    <Text as="span" color="fg.muted">
                      (+{ugx(e.price)})
                    </Text>
                  </Checkbox.Label>
                </Checkbox.Root>
              ))}
            </Stack>
          </Field>
        )}
      </Stack>

      <Box px={{ base: 5, md: 7 }} py={6} bg="brand.blue" color="white" aria-live="polite">
        <Text textStyle="eyebrow" color="brand.ice" mb={1}>
          Estimated total
        </Text>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={result.total}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <Text fontFamily="heading" fontWeight="700" fontSize={{ base: "3xl", md: "4xl" }} lineHeight="1.1">
              {ugx(result.total)}
            </Text>
          </motion.div>
        </AnimatePresence>
        <Stack gap={1} mt={2} fontSize="sm" color="whiteAlpha.800">
          <Text>
            About {ugx(result.unitPrice)} per {rule.quantity.single}
            {result.discountPercent > 0 && ` · ${result.discountPercent}% volume discount applied`}
          </Text>
          {result.minimumApplied && <Text>Minimum order value of {ugx(rule.minimum!)} applies.</Text>}
        </Stack>

        <HStack gap={3} mt={5} flexWrap="wrap">
          <Button asChild size="lg" rounded="full" bg="white" color="brand.blue" _hover={{ bg: "brand.ice" }} px={6}>
            <NextLink href={`/contact?service=${service}&product=${product}&estimate=${encodeURIComponent(summary)}`}>
              Request this quote <ArrowRight />
            </NextLink>
          </Button>
          <Button asChild size="lg" rounded="full" bg="#25D366" color="white" _hover={{ bg: "#1EBE5A" }} px={6}>
            <a
              href={whatsappLink(whatsapp, `Hello Citrix! I'd like to order: ${summary}`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaWhatsapp /> Send on WhatsApp
            </a>
          </Button>
        </HStack>

        <HStack gap={2} mt={5} align="flex-start" fontSize="xs" color="whiteAlpha.800">
          <Box flexShrink={0} mt="1px">
            <Info size={14} />
          </Box>
          <Text>
            This is an estimate, not a final price. We confirm the exact price after checking your files
            {rule.extras ? " or visiting the site" : ""}.{rule.note ? ` ${rule.note}` : ""}
          </Text>
        </HStack>
      </Box>
    </Box>
  );
}
