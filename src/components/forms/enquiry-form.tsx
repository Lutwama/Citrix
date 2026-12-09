"use client";

import {
  Box,
  Button,
  chakra,
  Field,
  Flex,
  HStack,
  Input,
  NativeSelect,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react";
import { ArrowLeft, ArrowRight, Check, Paperclip, Send, X } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { ServiceIcon } from "@/components/ui/service-icon";
import {
  ATTACHMENT_RULES,
  BUDGET_RANGES,
  CHANNELS,
  COUNTRIES,
  SERVICE_FIELDS,
  SERVICE_SLUGS,
  validateEnquiry,
  type DetailField,
  type ServiceSlug,
} from "@/lib/enquiry";

type Values = {
  service: ServiceSlug | "";
  details: Record<string, string | string[]>;
  description: string;
  budget: string;
  preferred_date: string;
  full_name: string;
  business_name: string;
  email: string;
  phone: string;
  country: string;
  preferred_channel: string;
  website: string;
};

const STEPS = [
  { title: "Service", fields: ["service", "details."] },
  { title: "Project", fields: ["description", "budget", "preferred_date"] },
  { title: "Contact", fields: ["full_name", "business_name", "email", "phone", "country", "preferred_channel"] },
] as const;

const toggleStyle = (checked: boolean) =>
  ({
    display: "flex",
    alignItems: "center",
    gap: 2,
    px: 4,
    py: 2.5,
    rounded: "full",
    borderWidth: "2px",
    borderColor: checked ? "brand.blue" : "line",
    bg: checked ? "surface.mist" : "surface",
    fontWeight: 600,
    fontSize: "sm",
    color: "ink",
    cursor: "pointer",
    transition: "all 0.15s",
    _hover: { borderColor: "brand.cyan" },
    _focusVisible: { outline: "2px solid", outlineColor: "brand.cyan", outlineOffset: "2px" },
  }) as const;

function FieldBox({
  label,
  error,
  required,
  help,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  help?: string;
  children: ReactNode;
}) {
  return (
    <Field.Root invalid={!!error} required={required}>
      <Field.Label>
        {label}
        {!required && (
          <Text as="span" color="fg.muted" fontWeight="400">
            {" "}
            (optional)
          </Text>
        )}
      </Field.Label>
      {children}
      {help && !error && <Field.HelperText>{help}</Field.HelperText>}
      <Field.ErrorText>{error}</Field.ErrorText>
    </Field.Root>
  );
}

export function EnquiryForm({
  services,
  initialService = "",
  initialDescription = "",
}: {
  services: { slug: string; title: string; icon: string }[];
  initialService?: string;
  initialDescription?: string;
}) {
  const router = useRouter();
  const [startedAt] = useState(() => Date.now());
  const [submissionKey] = useState(() => crypto.randomUUID());
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const preselected = SERVICE_SLUGS.includes(initialService as ServiceSlug) ? (initialService as ServiceSlug) : "";
  const [values, setValues] = useState<Values>({
    service: preselected,
    details: {},
    description: initialDescription,
    budget: "",
    preferred_date: "",
    full_name: "",
    business_name: "",
    email: "",
    phone: "",
    country: "Uganda",
    preferred_channel: "whatsapp",
    website: "",
  });

  const fields = useMemo(() => (values.service ? SERVICE_FIELDS[values.service] : []), [values.service]);
  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues((v) => ({ ...v, [key]: value }));
  const setDetail = (name: string, value: string | string[]) =>
    setValues((v) => ({ ...v, details: { ...v.details, [name]: value } }));

  function payload() {
    return { ...values, submission_key: submissionKey, started_at: startedAt };
  }

  // Validate the whole form, then keep only the errors that belong to a step.
  function stepErrors(i: number, all: Record<string, string>) {
    return Object.fromEntries(
      Object.entries(all).filter(([k]) => STEPS[i].fields.some((f) => (f.endsWith(".") ? k.startsWith(f) : k === f))),
    );
  }

  function checkStep(i: number) {
    const result = validateEnquiry(payload());
    const own = result.ok ? {} : stepErrors(i, result.errors);
    setErrors(own);
    return Object.keys(own).length === 0;
  }

  function next() {
    if (checkStep(step)) {
      setErrors({});
      setStep((s) => s + 1);
    }
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const all = [...files, ...Array.from(list)].slice(0, ATTACHMENT_RULES.maxFiles);
    const total = all.reduce((n, f) => n + f.size, 0);
    const bad = all.find((f) => !ATTACHMENT_RULES.accept.split(",").some((ext) => f.name.toLowerCase().endsWith(ext)));
    if (bad) return setFileError(`"${bad.name}" isn't a supported file. Use PDF, JPG, PNG, WEBP or DOCX.`);
    if (total > ATTACHMENT_RULES.maxTotalBytes)
      return setFileError("Attachments must be under 4 MB in total. Send larger files on WhatsApp or by email.");
    setFileError("");
    setFiles(all);
  }

  async function submit() {
    const result = validateEnquiry(payload());
    if (!result.ok) {
      const firstBad = STEPS.findIndex((_, i) => Object.keys(stepErrors(i, result.errors)).length > 0);
      setStep(Math.max(0, firstBad));
      setErrors(firstBad >= 0 ? stepErrors(firstBad, result.errors) : result.errors);
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    const body = new FormData();
    body.append("payload", JSON.stringify(payload()));
    files.forEach((f) => body.append("files", f));
    try {
      const res = await fetch("/api/enquiries", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reference) {
        if (data.errors) setErrors(data.errors);
        throw new Error(data.error ?? "We couldn't submit your enquiry. Please try again or contact us on WhatsApp.");
      }
      router.push(`/enquire/thank-you?ref=${encodeURIComponent(data.reference)}&service=${values.service}`);
    } catch (e) {
      setSubmitError((e as Error).message);
      setSubmitting(false);
    }
  }

  const serviceTitle = services.find((s) => s.slug === values.service)?.title;

  function renderDetail(f: DetailField) {
    const error = errors[`details.${f.name}`];
    const value = values.details[f.name] ?? (f.type === "checkboxes" ? [] : "");
    if (f.type === "checkboxes") {
      const list = value as string[];
      return (
        <Box key={f.name} gridColumn={{ md: "span 2" }}>
          <FieldBox label={f.label} error={error} required={f.required}>
            <Flex gap={2} wrap="wrap" role="group">
              {f.options!.map((o) => {
                const checked = list.includes(o);
                return (
                  <chakra.button
                    key={o}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => setDetail(f.name, checked ? list.filter((x) => x !== o) : [...list, o])}
                    {...toggleStyle(checked)}
                  >
                    {checked && <Check size={14} />}
                    {o}
                  </chakra.button>
                );
              })}
            </Flex>
          </FieldBox>
        </Box>
      );
    }
    if (f.type === "select") {
      return (
        <FieldBox key={f.name} label={f.label} error={error} required={f.required}>
          <NativeSelect.Root>
            <NativeSelect.Field
              placeholder="Select…"
              value={value as string}
              onChange={(e) => setDetail(f.name, e.target.value)}
            >
              {f.options!.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </FieldBox>
      );
    }
    if (f.type === "textarea") {
      return (
        <Box key={f.name} gridColumn={{ md: "span 2" }}>
          <FieldBox label={f.label} error={error} required={f.required}>
            <Textarea
              rows={3}
              placeholder={f.placeholder}
              value={value as string}
              onChange={(e) => setDetail(f.name, e.target.value)}
            />
          </FieldBox>
        </Box>
      );
    }
    return (
      <FieldBox key={f.name} label={f.label} error={error} required={f.required}>
        <Input
          type={f.type === "number" ? "text" : f.type}
          inputMode={f.type === "number" ? "numeric" : undefined}
          placeholder={f.placeholder}
          value={value as string}
          onChange={(e) => setDetail(f.name, e.target.value)}
        />
      </FieldBox>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (step < STEPS.length - 1) next();
        else void submit();
      }}
    >
      <HStack as="ol" gap={0} mb={10} aria-label="Progress">
        {STEPS.map((s, i) => (
          <Flex
            as="li"
            key={s.title}
            align="center"
            flex={i < STEPS.length - 1 ? 1 : undefined}
            listStyleType="none"
            aria-current={i === step ? "step" : undefined}
          >
            <HStack gap={2}>
              <Box
                display="grid"
                placeItems="center"
                boxSize={9}
                rounded="full"
                fontWeight="700"
                fontSize="sm"
                bg={i <= step ? "brand.blue" : "surface.mist"}
                color={i <= step ? "white" : "heading"}
              >
                {i < step ? <Check size={16} /> : i + 1}
              </Box>
              <Text
                fontWeight="700"
                fontFamily="heading"
                color={i <= step ? "heading" : "fg.muted"}
                display={{ base: i === step ? "block" : "none", sm: "block" }}
              >
                {s.title}
              </Text>
            </HStack>
            {i < STEPS.length - 1 && <Box flex="1" h="2px" mx={3} bg={i < step ? "brand.blue" : "line"} />}
          </Flex>
        ))}
      </HStack>

      {/* Honeypot: hidden from people and screen readers; bots tend to fill it in. */}
      <Box position="absolute" left="-10000px" aria-hidden>
        <label>
          Website
          <input
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={(e) => set("website", e.target.value)}
          />
        </label>
      </Box>

      <motion.div
        key={step}
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.25 }}
      >
        {step === 0 && (
          <Stack gap={8}>
            <FieldBox label="Which service do you need?" error={errors.service} required>
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3} w="full" role="radiogroup">
                {services.map((s) => {
                  const checked = values.service === s.slug;
                  return (
                    <chakra.button
                      type="button"
                      key={s.slug}
                      role="radio"
                      aria-checked={checked}
                      onClick={() => setValues((v) => ({ ...v, service: s.slug as ServiceSlug, details: {} }))}
                      display="flex"
                      alignItems="center"
                      gap={3}
                      p={3.5}
                      textAlign="start"
                      rounded="xl"
                      borderWidth="2px"
                      borderColor={checked ? "brand.blue" : "line"}
                      bg={checked ? "surface.mist" : "surface"}
                      cursor="pointer"
                      _hover={{ borderColor: "brand.cyan" }}
                      _focusVisible={{ outline: "2px solid", outlineColor: "brand.cyan", outlineOffset: "2px" }}
                    >
                      <Box
                        display="grid"
                        placeItems="center"
                        boxSize={9}
                        rounded="lg"
                        bg={checked ? "brand.blue" : "surface.mist"}
                        color={checked ? "white" : "heading"}
                        flexShrink={0}
                      >
                        <ServiceIcon name={s.icon} size={18} />
                      </Box>
                      <Text fontWeight="700" fontSize="sm" color="ink" flex="1">
                        {s.title}
                      </Text>
                    </chakra.button>
                  );
                })}
              </SimpleGrid>
            </FieldBox>
            {fields.length > 0 && (
              <Box>
                <Text fontFamily="heading" fontWeight="700" color="heading" mb={4}>
                  About your {serviceTitle ?? "project"}
                </Text>
                <SimpleGrid columns={{ base: 1, md: 2 }} gap={5}>
                  {fields.map(renderDetail)}
                </SimpleGrid>
              </Box>
            )}
          </Stack>
        )}

        {step === 1 && (
          <Stack gap={6}>
            <FieldBox label="Describe your project" error={errors.description} required>
              <Textarea
                rows={6}
                placeholder="What do you need, and what is it for? Include anything that will help us quote accurately."
                value={values.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </FieldBox>
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
              <FieldBox label="Budget" error={errors.budget}>
                <NativeSelect.Root>
                  <NativeSelect.Field
                    placeholder="Select a range"
                    value={values.budget}
                    onChange={(e) => set("budget", e.target.value)}
                  >
                    {BUDGET_RANGES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </FieldBox>
              <FieldBox label="Preferred completion date" error={errors.preferred_date}>
                <Input
                  type="date"
                  value={values.preferred_date}
                  onChange={(e) => set("preferred_date", e.target.value)}
                />
              </FieldBox>
            </SimpleGrid>
            <FieldBox
              label="Attachments"
              error={fileError}
              help="Artwork, photos, briefs or references: PDF, JPG, PNG, WEBP or DOCX, up to 3 files and 4 MB in total."
            >
              <Stack gap={2} w="full">
                {files.map((f, i) => (
                  <HStack
                    key={`${f.name}-${i}`}
                    justify="space-between"
                    p={3}
                    rounded="lg"
                    bg="surface.mist"
                    fontSize="sm"
                  >
                    <HStack gap={2} minW={0}>
                      <Paperclip size={16} />
                      <Text truncate>{f.name}</Text>
                      <Text color="fg.muted" flexShrink={0}>
                        {(f.size / 1024 / 1024).toFixed(1)} MB
                      </Text>
                    </HStack>
                    <Button
                      size="xs"
                      variant="ghost"
                      aria-label={`Remove ${f.name}`}
                      onClick={() => setFiles(files.filter((_, j) => j !== i))}
                    >
                      <X size={14} />
                    </Button>
                  </HStack>
                ))}
                {files.length < ATTACHMENT_RULES.maxFiles && (
                  <chakra.label
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    gap={2}
                    p={4}
                    rounded="lg"
                    borderWidth="2px"
                    borderStyle="dashed"
                    borderColor="line"
                    color="heading"
                    fontWeight="600"
                    cursor="pointer"
                    _hover={{ borderColor: "brand.cyan" }}
                  >
                    <Paperclip size={18} /> Add files
                    <input
                      type="file"
                      multiple
                      accept={ATTACHMENT_RULES.accept}
                      style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
                      onChange={(e) => {
                        addFiles(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </chakra.label>
                )}
              </Stack>
            </FieldBox>
          </Stack>
        )}

        {step === 2 && (
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
            <FieldBox label="Full name" error={errors.full_name} required>
              <Input autoComplete="name" value={values.full_name} onChange={(e) => set("full_name", e.target.value)} />
            </FieldBox>
            <FieldBox label="Business name" error={errors.business_name}>
              <Input
                autoComplete="organization"
                value={values.business_name}
                onChange={(e) => set("business_name", e.target.value)}
              />
            </FieldBox>
            <FieldBox label="Email" error={errors.email} required>
              <Input
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={(e) => set("email", e.target.value)}
              />
            </FieldBox>
            <FieldBox label="Phone / WhatsApp" error={errors.phone} required>
              <Input
                type="tel"
                autoComplete="tel"
                placeholder="+256 7XX XXX XXX"
                value={values.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
            </FieldBox>
            <FieldBox label="Country" error={errors.country} required>
              <NativeSelect.Root>
                <NativeSelect.Field value={values.country} onChange={(e) => set("country", e.target.value)}>
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </FieldBox>
            <FieldBox label="How should we contact you?" error={errors.preferred_channel} required>
              <Flex gap={2} wrap="wrap" role="radiogroup">
                {CHANNELS.map((c) => {
                  const checked = values.preferred_channel === c.value;
                  return (
                    <chakra.button
                      key={c.value}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      onClick={() => set("preferred_channel", c.value)}
                      {...toggleStyle(checked)}
                    >
                      {checked && <Check size={14} />}
                      {c.label}
                    </chakra.button>
                  );
                })}
              </Flex>
            </FieldBox>
          </SimpleGrid>
        )}
      </motion.div>

      {submitError && (
        <Box mt={6} p={4} rounded="lg" bg="red.50" color="red.700" role="alert">
          {submitError}
        </Box>
      )}

      <Flex mt={10} justify="space-between" gap={3}>
        {step > 0 ? (
          <Button
            type="button"
            variant="ghost"
            colorPalette="brand"
            rounded="full"
            onClick={() => {
              setErrors({});
              setStep((s) => s - 1);
            }}
          >
            <ArrowLeft /> Back
          </Button>
        ) : (
          <span />
        )}
        <Button
          type="submit"
          colorPalette="brand"
          rounded="full"
          size="lg"
          px={8}
          loading={submitting}
          loadingText="Sending…"
        >
          {step < STEPS.length - 1 ? (
            <>
              Continue <ArrowRight />
            </>
          ) : (
            <>
              Send enquiry <Send />
            </>
          )}
        </Button>
      </Flex>
    </form>
  );
}
