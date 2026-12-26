import { publicApiEndpoint } from "@/lib/fg1/api";
import { readAllowance, readHigh } from "./agent";
import { currentPass, keepAllowance, keepMonth, type Allowance, type HighMonth } from "./allowance";

/**
 * What is left today and this month, asked before any question is: for the list of levels and for the page "Your questions". It uses nothing up.
 * The pass goes in the body, never in the address, where a log would keep it.
 */
export interface Usage { today: Allowance; high: HighMonth | null }

/** Undefined when the service gave no usable answer. */
export async function readUsage(visitor: string | null, token: string | null, signal?: AbortSignal, get: typeof fetch = fetch): Promise<Usage | undefined> {
  try {
    const r = await get(publicApiEndpoint("/ask/usage"), {
      method: "POST", signal, credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(visitor ? { visitor } : {}),
    });
    if (!r.ok) return undefined;
    const said = (await r.json()) as { today?: unknown; high?: unknown };
    const today = readAllowance(said.today), high = readHigh(said.high);
    // A monthly number that cannot be read is not the same as none.
    return today && (high || said.high === null) ? { today, high } : undefined;
  } catch {
    return undefined;
  }
}

export type UsageState = "reading" | "ready" | "away";
/** Opening the list again and again asks no more often than this. */
const LEAST_MS = 10_000;
const PATIENCE_MS = 10_000;

let state: UsageState = "reading", askedAt = -Infinity, round = 0;
/** Set by the chat once it is certain who is there: gives their session key, or null for a guest. */
let who: (() => Promise<string | null>) | null = null;
const listeners = new Set<() => void>();
function put(next: UsageState) {
  if (next === state) return;
  state = next;
  listeners.forEach((listener) => listener());
}

export const usage = {
  get: (): UsageState => state,
  server: (): UsageState => "reading",
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  /** Someone else may be there now, so what was known of the month is forgotten and asked again. */
  connect(next: () => Promise<string | null>): () => void {
    who = next;
    keepMonth(undefined);
    put("reading");
    void usage.refresh(0);
    return () => { if (who === next) { who = null; round++; } };
  },
  async refresh(least = LEAST_MS): Promise<void> {
    if (!who || Date.now() - askedAt < least) return;
    askedAt = Date.now();
    const mine = ++round, stop = new AbortController(), timer = setTimeout(() => stop.abort(), PATIENCE_MS);
    const token = await who().catch(() => null);
    const said = await readUsage(currentPass(), token, stop.signal);
    clearTimeout(timer);
    // A later reading, or another person, has taken its place.
    if (mine !== round) return;
    if (said) { keepAllowance(null, said.today); keepMonth(said.high); }
    put(said ? "ready" : "away");
  },
  /** For tests: as after a reload. */
  forget(): void { state = "reading"; askedAt = -Infinity; round++; who = null; },
};
