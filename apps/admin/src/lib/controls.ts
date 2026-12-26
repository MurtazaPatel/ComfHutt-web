import { atTime } from "./words";

export interface Notice { en: string; gu: string; tone: "info" | "problem"; until: string }
export interface Flag { on: boolean; percent: number }
export interface Control {
  key: string; label: string; help: string; kind: "switch" | "number" | "notice" | "flag"; unit: string | null; min: number | null; max: number | null; wired: boolean; write: string;
  value: unknown; from: "staff" | "server"; ignored: boolean; server_value: unknown; version: number; changed_by: string | null; changed_at: string | null; reason: string | null;
}

/** A value in words, for the screen and for the question before a change. */
export function said(c: Pick<Control, "kind" | "unit">, value: unknown): string {
  if (c.kind === "switch") return value ? "On" : "Off";
  // Only the monthly numbers can be empty: without one there is no monthly limit.
  if (c.kind === "number" && value === null) return "No limit";
  if (c.kind === "number") return c.unit === "USD" ? `$${Number(value)}` : `${Number(value)} ${c.unit ?? ""}`.trim();
  if (c.kind === "flag") { const f = value as Flag; return f.on && f.percent > 0 ? `Shown to ${f.percent}% of visitors` : "Shown to nobody"; }
  const n = value as Notice | null;
  return !n ? "Not shown" : Date.parse(n.until) < Date.now() ? `Over since ${atTime(n.until)}` : `Shown until ${atTime(n.until)}: ${n.en}`;
}
