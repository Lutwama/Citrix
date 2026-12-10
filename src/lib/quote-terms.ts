import { fmtDate } from "./format";

// Which terms a quotation shows: the one rule used by the admin page, the
// quotation PDF and the customer portal, so all three always agree.
//
// - A draft shows its own terms, or else the current default terms from
//   Settings as a preview. Migration 0007 saves them with the quotation when it
//   is issued.
// - An issued, accepted or declined quotation shows only the terms stored on
//   it, never the current default, so later changes to the default cannot
//   change what was issued. Quotations issued before migration 0007 (no
//   terms_saved_at) are shown exactly as stored too.

export type TermsSource = "own" | "default" | "none" | "saved" | "historical";

export type EffectiveTerms = {
  /** The text to show, or null for no Terms section. */
  text: string | null;
  source: TermsSource;
  /** A short note for staff on where the terms come from. Never shown to customers. */
  note: string;
};

type QuoteForTerms = {
  status: string;
  terms: string | null;
  terms_saved_at?: string | null;
};

const hasText = (s: string | null | undefined): s is string => typeof s === "string" && s.trim() !== "";

export function effectiveTerms(q: QuoteForTerms, defaultTerms: string | null | undefined): EffectiveTerms {
  if (q.status === "draft") {
    if (hasText(q.terms))
      return { text: q.terms, source: "own", note: "This quotation's own terms. Saved with it when issued." };
    if (hasText(defaultTerms))
      return {
        text: defaultTerms,
        source: "default",
        note: "Default terms from Settings. Saved with the quotation when issued.",
      };
    return {
      text: null,
      source: "none",
      note: "No terms. The quotation will be issued without a Terms section unless terms are added first.",
    };
  }
  const text = hasText(q.terms) ? q.terms : null;
  if (q.terms_saved_at)
    return {
      text,
      source: "saved",
      note: text
        ? `Saved with the quotation when issued on ${fmtDate(q.terms_saved_at)}.`
        : `Issued without terms on ${fmtDate(q.terms_saved_at)}.`,
    };
  return {
    text,
    source: "historical",
    note: "Issued before terms were saved with quotations. Only terms stored on this quotation are shown.",
  };
}
