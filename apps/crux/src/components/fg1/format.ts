import type { CheckCode } from "../../lib/fg1/types";

export const CHECK_ORDER: readonly CheckCode[] = ["L", "D", "B", "C", "X", "P", "Z"];

const dateParts = { day: "numeric", month: "short", year: "numeric" } as const;
/** A plain date ("2027-04-30") is that date everywhere. */
const plainDate = new Intl.DateTimeFormat("en-IN", { ...dateParts, timeZone: "UTC" });
/** A moment ("2026-11-11T18:31:18Z") is shown as the day it was in India, on every screen and share picture. */
const indiaDate = new Intl.DateTimeFormat("en-IN", { ...dateParts, timeZone: "Asia/Kolkata" });

const numberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export function formatDate(value: string | null): string {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return (/^\d{4}-\d{2}-\d{2}$/.test(value) ? plainDate : indiaDate).format(date);
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

/** "1,124 sq ft", or "1,124–1,380 sq ft" when the homes differ. */
export function formatCarpet({ min, max }: { min: number; max: number }): string {
  const [from, to] = [formatNumber(min), formatNumber(max)];
  return `${from === to ? from : `${from}–${to}`} sq ft`;
}

export function safeHttpUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function confidenceLabel(confidence: number): string {
  if (confidence <= 0) return "Confidence not available";
  if (confidence < 0.45) return "Lower evidence confidence";
  if (confidence < 0.75) return "Medium evidence confidence";
  return "Higher evidence confidence";
}

export const confidenceExplanation =
  "Confidence describes how much supporting evidence was available. It is not a probability that this result is correct.";

export const fieldClassName =
  "min-h-12 w-full rounded-[var(--radius-control)] border border-crux-border bg-crux-bg-primary px-4 py-3 text-base text-crux-text-primary placeholder:text-crux-text-muted focus:border-crux-green-mid disabled:opacity-60";
