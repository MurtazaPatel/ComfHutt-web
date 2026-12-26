import type { Effort } from "@/lib/ask/effort";

/**
 * What the staff switched, as the server tells every visitor: the notice bar, the answer levels and the chat itself. One reading serves all of
 * them. On unless NEXT_PUBLIC_CRUX_LIVE is 0. Without an answer nothing is known, and everything is offered as if nothing were switched off.
 */
export const LIVE_ENABLED = process.env.NEXT_PUBLIC_CRUX_LIVE !== "0";
export interface SiteNotice { en: string; gu: string; tone: "info" | "problem"; until: string }
export interface Live {
  notice: SiteNotice | null;
  /** False only when the server says so. */
  chat: boolean;
  /** Null: not known. */
  efforts: Record<Effort, boolean> | null;
}

/** Beside the account pages of the server, not under the public grade API. */
const address = () => `${process.env.NEXT_PUBLIC_API_URL}/crux/live`;
const isText = (v: unknown): v is string => typeof v === "string" && v.length <= 200;

function noticeOf(notice: Partial<SiteNotice> | null | undefined): SiteNotice | null {
  if (!notice || !isText(notice.en) || !isText(notice.gu) || !(Date.parse(notice.until ?? "") > Date.now())) return null;
  return { en: notice.en, gu: notice.gu, tone: notice.tone === "problem" ? "problem" : "info", until: notice.until! };
}
/** All three or none: half an answer would switch off a level nobody switched off. */
function effortsOf(value: unknown): Live["efforts"] {
  const { instant, medium, high } = (value ?? {}) as Record<string, unknown>;
  return typeof instant === "boolean" && typeof medium === "boolean" && typeof high === "boolean" ? { instant, medium, high } : null;
}

/** Undefined when the server gave no usable answer. */
export async function readLive(signal?: AbortSignal, get: typeof fetch = fetch): Promise<Live | undefined> {
  try {
    const r = await get(address(), { signal, credentials: "omit", cache: "no-store" });
    if (!r.ok) return undefined;
    const said = (await r.json()) as { notice?: SiteNotice | null; chat?: unknown; efforts?: unknown };
    return { notice: noticeOf(said.notice), chat: said.chat !== false, efforts: effortsOf(said.efforts) };
  } catch {
    return undefined;
  }
}

const UNKNOWN: Live = { notice: null, chat: true, efforts: null };
/** A page in view asks this often. */
const EVERY_MS = 60_000;
/** The server itself looks this often, so asking again sooner tells nothing new. */
const LEAST_MS = 10_000;
/** A server that no longer answers may not keep a level switched off for longer than this. */
const HOLDS_MS = 5 * 60_000;

let now = UNKNOWN, askedAt = -Infinity, toldAt = -Infinity, running = false;
const listeners = new Set<() => void>();
function put(next: Live) {
  if (JSON.stringify(next) === JSON.stringify(now)) return;
  now = next;
  listeners.forEach((listener) => listener());
}

export const live = {
  get: (): Live => now,
  server: (): Live => UNKNOWN,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  /** Asks again, unless that was done a moment ago or nobody is looking. `least` is 0 when an answer has just shown that this page is behind. */
  async refresh(least = LEAST_MS): Promise<void> {
    if (!LIVE_ENABLED || !process.env.NEXT_PUBLIC_API_URL || running || document.hidden || Date.now() - askedAt < least) return;
    running = true;
    askedAt = Date.now();
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), LEAST_MS);
    const said = await readLive(stop.signal);
    clearTimeout(timer);
    running = false;
    if (said) { toldAt = Date.now(); put(said); }
    // The notice carries its own end, so it may stay.
    else if (Date.now() - toldAt > HOLDS_MS) put({ ...UNKNOWN, notice: now.notice });
  },
  /** Once a page: at once, when the page comes into view again, and once a minute while it is in view. */
  watch(): () => void {
    const look = () => void live.refresh();
    look();
    const timer = setInterval(look, EVERY_MS);
    document.addEventListener("visibilitychange", look);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", look); };
  },
  /** For tests: as after a reload. */
  forget(): void { now = UNKNOWN; askedAt = toldAt = -Infinity; running = false; },
};
