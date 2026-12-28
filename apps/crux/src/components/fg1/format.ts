import type { Words } from "../../lib/ask/words/en";
import type { CheckCode, GradePayload } from "../../lib/fg1/types";

export const CHECK_ORDER: readonly CheckCode[] = ["L", "D", "B", "C", "X", "P", "Z"];

const dateParts = { day: "numeric", month: "numeric", year: "numeric" } as const;
/** A plain date ("2027-04-30") is that date everywhere. */
const plainDate = new Intl.DateTimeFormat("en-IN", { ...dateParts, timeZone: "UTC" });
/** A moment ("2026-11-11T18:31:18Z") is shown as the day it was in India, on every screen and share picture. */
const indiaDate = new Intl.DateTimeFormat("en-IN", { ...dateParts, timeZone: "Asia/Kolkata" });

const numberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export function formatDate(value: string | null, words: Words): string {
  if (!value) return words.common.notAvailable;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = (/^\d{4}-\d{2}-\d{2}$/.test(value) ? plainDate : indiaDate).formatToParts(date);
  const figure = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return words.format.date({ day: figure("day"), month: words.format.months[figure("month") - 1] ?? "", year: figure("year") });
}

/** A value from the register, in the reader's language where it has fixed words for it, and otherwise as filed. */
export function asFiled(value: string | null, words: Words): string {
  if (!value) return words.common.notAvailable;
  return Object.hasOwn(words.register, value) ? words.register[value]! : value;
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

/** "1,124 sq ft", or "1,124–1,380 sq ft" when the homes differ. */
export function formatCarpet({ min, max }: { min: number; max: number }, words: Words): string {
  const [from, to] = [formatNumber(min), formatNumber(max)];
  return words.format.carpet({ from, to: from === to ? null : to });
}

/** Shops and flats share one count, and one range of areas, in these projects. */
export const countsShops = (projectType: string | null): boolean => /mixed/i.test(projectType ?? "");

/** The completion date inside a registration number, when it is in another month than GujRERA’s own date field. */
export function dateInNumber(registration: string | null, field: string | null): string | null {
  const m = /\/\d{6}\/(\d{2})(\d{2})(\d{2})$/.exec((registration ?? "").trim());
  if (!m || !field || Number(m[2]) < 1 || Number(m[2]) > 12 || Number(m[1]) < 1 || Number(m[1]) > 31) return null;
  const date = `20${m[3]}-${m[2]}-${m[1]}`;
  return date.slice(0, 7) === field.slice(0, 7) ? null : date;
}

/** What a price is an average of: "unsold homes" when it leaves the shops out, else "unsold units". */
export function pricedUnits({ basis, covers }: NonNullable<NonNullable<GradePayload["facts"]>["price"]>): string {
  return `${basis === "unbooked" ? "unsold" : "booked"} ${covers === "homes" ? "homes" : covers === "commercial" ? "shops and offices" : "units"}`;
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

export function confidenceLabel(confidence: number, words: Words): string {
  if (confidence <= 0) return words.card.confidence.none;
  if (confidence < 0.45) return words.card.confidence.low;
  if (confidence < 0.75) return words.card.confidence.medium;
  return words.card.confidence.high;
}

export const fieldClassName =
  "min-h-12 w-full rounded-[var(--radius-control)] border border-crux-border bg-crux-bg-primary px-4 py-3 text-base text-crux-text-primary placeholder:text-crux-text-muted focus:border-crux-green-mid disabled:opacity-60";
