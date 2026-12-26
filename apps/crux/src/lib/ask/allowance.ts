import type { Effort } from "./effort";

/** The free questions of today, as the service counts them. Every number about them on screen comes from here. */
export interface Allowance {
  left: number;
  perDay: number;
  /** How many a question takes at each level. */
  uses: Record<Effort, number>;
  resetsAt: string;
}

/** High answers this month. `left` null: the service could not read it just now. `signIn`: High is only for people who are signed in. */
export interface HighMonth { left: number | null; perMonth: number; resetsAt: string; signIn: boolean }

/** Why the AI could not take part: this person's own questions, many from one shared connection, or everyone's. */
export type Limited = "visitor" | "connection" | "everyone";

const KEY = "crux-pass";
interface Kept { pass: string; until: string }

let held: Kept | null | undefined;
let latest: Allowance | null = null;
/** Undefined: not told yet. Null: there is no monthly number. */
let month: HighMonth | null | undefined;
const listeners = new Set<() => void>();

function parse(value: unknown): Kept | null {
  if (typeof value !== "object" || value === null) return null;
  const { pass, until } = value as Record<string, unknown>;
  return typeof pass === "string" && isPass(pass) && typeof until === "string" && !Number.isNaN(Date.parse(until)) ? { pass, until } : null;
}
export const isPass = (value: string): boolean => /^[\x21-\x7e]{1,200}$/.test(value);

/**
 * The service's own count, sealed. It goes back to that service and nowhere else, and is thrown away when the service says it is over:
 * with the day, or with the month once High was asked. Null until the service has given one: nothing is made up here.
 */
export function currentPass(now = Date.now()): string | null {
  if (held === undefined) {
    try { held = parse(JSON.parse(localStorage.getItem(KEY) ?? "null")); } catch { held = null; }
  }
  if (held && Date.parse(held.until) <= now) forgetPass();
  return held?.pass ?? null;
}

export function forgetPass(): void {
  held = null;
  try { localStorage.removeItem(KEY); } catch { /* Then it was only ever in memory. */ }
}

export function keepPass(pass: string, until: string): void {
  held = { pass, until };
  try { localStorage.setItem(KEY, JSON.stringify(held)); } catch { /* Storage can be blocked. It then lasts as long as the page. */ }
}

/** `until` is given when the pass outlives the day. */
export function keepAllowance(pass: string | null, allowance: Allowance | null, until: string | null = null): void {
  if (allowance) latest = allowance;
  if (pass && allowance) keepPass(pass, until ?? allowance.resetsAt);
  listeners.forEach((listener) => listener());
}

export function keepMonth(next: HighMonth | null | undefined): void {
  month = next;
  listeners.forEach((listener) => listener());
}

/** Undefined once the month is over: the page has to ask again. */
export const highMonth = {
  get: (): HighMonth | null | undefined => (month && Date.parse(month.resetsAt) <= Date.now() ? undefined : month),
  server: (): undefined => undefined,
};
export const noHighLeft = (high: HighMonth | null | undefined): boolean => high?.left === 0;

/** What the service last said, while it is still the same day. */
export const allowance = {
  get: (): Allowance | null => (latest && Date.parse(latest.resetsAt) > Date.now() ? latest : null),
  server: (): Allowance | null => null,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
};

/** For tests: as after a reload. */
export function reloadAllowance(): void { held = undefined; latest = null; month = undefined; }

/** The clock in India. Null at midnight, which has a word of its own. */
export function resetClock(resetsAt: string): string | null {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(resetsAt));
  return parts === "00:00" ? null : parts;
}
