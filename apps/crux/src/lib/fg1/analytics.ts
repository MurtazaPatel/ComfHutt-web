import { isTeam } from "@/lib/team";
import { publicApiEndpoint } from "./api";
import type { PublicEvent, PublicEventName } from "./types";
import { sanitizePublicEvent } from "./validation";

const SESSION_KEY = "crux.fg1.session_rand";
const MAX_BATCH = 50;
const MAX_QUEUE = 250;
const SAFE_SHORT_TEXT = /^[\w .:/-]{1,40}$/;

export interface TrackEventDetails {
  project_id?: string;
  tag?: string;
  /** Length only. There is deliberately no query/text field in this API. */
  query_len?: number;
}

export interface AnalyticsOptions {
  /** Full /events URL. Primarily for tests; production derives NEXT_PUBLIC_API_URL. */
  endpoint?: string;
  enabled?: boolean;
  fetchFn?: typeof fetch;
  now?: () => number;
  flushIntervalMs?: number;
  storage?: Storage | null;
  randomId?: () => string;
}

function defaultEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_CGM21_ANALYTICS_ENABLED === "1") return true;
  if (process.env.NEXT_PUBLIC_CGM21_ANALYTICS_ENABLED === "0") return false;
  if (process.env.NEXT_PUBLIC_CGM21_USE_FIXTURES === "1" || process.env.NODE_ENV === "test") return false;
  return true;
}

function randomSessionId(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.getRandomValues) {
    const bytes = new Uint8Array(16);
    cryptoApi.getRandomValues(bytes);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  // Non-security identifier only; no user or device fingerprint is derived.
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`.slice(0, 40);
}

function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

function readSessionId(storage: Storage | null, randomId: () => string): string {
  try {
    const existing = storage?.getItem(SESSION_KEY);
    if (existing && /^[A-Za-z0-9_-]{8,40}$/.test(existing)) return existing;
  } catch {
    // In-memory fallback still guarantees one identifier for this tab instance.
  }
  const generated = randomId();
  const id = /^[A-Za-z0-9_-]{8,40}$/.test(generated) ? generated : randomSessionId();
  try {
    storage?.setItem(SESSION_KEY, id);
  } catch {
    // Storage can be denied; never fall back to localStorage or a cookie.
  }
  return id;
}

export function captureUtmSource(search: string): string | undefined {
  try {
    const value = new URLSearchParams(search).get("utm_source")?.trim();
    return value && SAFE_SHORT_TEXT.test(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export class Fg1Analytics {
  private readonly enabled: boolean;
  private readonly endpoint: string | undefined;
  private readonly fetchFn: typeof fetch | undefined;
  private readonly now: () => number;
  private readonly sessionRand: string;
  private readonly flushIntervalMs: number;
  private queue: PublicEvent[] = [];
  private timer: ReturnType<typeof setInterval> | undefined;
  private inFlight: Promise<void> | undefined;
  private beaconRequested = false;
  private readonly utmSource: string | undefined;
  private readonly pageHideListener = () => {
    void this.flush(true);
  };
  private readonly visibilityListener = () => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") void this.flush(true);
  };

  constructor(options: AnalyticsOptions = {}) {
    this.enabled = options.enabled ?? defaultEnabled();
    this.endpoint = options.endpoint;
    this.fetchFn = options.fetchFn;
    this.now = options.now ?? Date.now;
    this.flushIntervalMs = options.flushIntervalMs ?? 4_000;
    this.sessionRand = readSessionId(
      options.storage === undefined ? browserStorage() : options.storage,
      options.randomId ?? randomSessionId,
    );
    this.utmSource = typeof window === "undefined" ? undefined : captureUtmSource(window.location.search);
    if (this.enabled && typeof window !== "undefined") {
      this.timer = setInterval(() => void this.flush(), this.flushIntervalMs);
      window.addEventListener("pagehide", this.pageHideListener);
      document.addEventListener("visibilitychange", this.visibilityListener);
    }
  }

  get pendingCount(): number {
    return this.queue.length;
  }

  trackPageView(details: TrackEventDetails = {}): void {
    this.trackEvent("page_view", details);
  }

  trackEvent(name: PublicEventName, details: TrackEventDetails = {}): void {
    if (!this.enabled || isTeam()) return;
    const candidate = {
      ts: new Date(this.now()).toISOString(),
      name,
      session_rand: this.sessionRand,
      project_id: details.project_id,
      tag: details.tag,
      query_len: details.query_len,
      utm_source: this.utmSource,
      event_id: randomSessionId(),
      // Do not add path, query, email, user, IP or arbitrary metadata here.
    };
    const event = sanitizePublicEvent(candidate);
    if (!event) return;
    this.queue.push(event);
    if (this.queue.length > MAX_QUEUE) this.queue.splice(0, this.queue.length - MAX_QUEUE);
    if (this.queue.length >= MAX_BATCH) void this.flush();
  }

  /** Flush all queued batches (maximum 50 each). Beacon is used for pagehide/hidden. */
  async flush(preferBeacon = false): Promise<void> {
    if (!this.enabled || this.queue.length === 0) return;
    this.beaconRequested ||= preferBeacon;
    if (this.inFlight) return this.inFlight;
    this.inFlight = (async () => {
      while (this.queue.length > 0) {
        const useBeacon = this.beaconRequested;
        this.beaconRequested = false;
        const batch = this.queue.slice(0, MAX_BATCH);
        const sent = await this.send(batch, useBeacon);
        if (!sent) break;
        this.queue.splice(0, batch.length);
      }
    })();
    try {
      await this.inFlight;
    } finally {
      this.inFlight = undefined;
    }
  }

  private async send(batch: PublicEvent[], preferBeacon: boolean): Promise<boolean> {
    let endpoint: string;
    try {
      endpoint = this.endpoint ?? publicApiEndpoint("/events");
    } catch {
      return false;
    }
    const body = JSON.stringify(batch);
    if (preferBeacon && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      try {
        const accepted = navigator.sendBeacon(endpoint, new Blob([body], { type: "application/json" }));
        if (accepted) return true;
      } catch {
        // Fall through to keepalive fetch.
      }
    }
    const fetchImpl = this.fetchFn ?? globalThis.fetch;
    if (typeof fetchImpl !== "function") return false;
    try {
      const response = await fetchImpl(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      });
      return response.ok;
    } catch {
      // Events are best-effort. No console output: payloads must never enter logs.
      return false;
    }
  }

  destroy(): void {
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
    if (typeof window !== "undefined") {
      window.removeEventListener("pagehide", this.pageHideListener);
      document.removeEventListener("visibilitychange", this.visibilityListener);
    }
  }
}

export function createAnalytics(options: AnalyticsOptions = {}): Fg1Analytics {
  return new Fg1Analytics(options);
}

let defaultAnalytics: Fg1Analytics | undefined;
function analyticsInstance(): Fg1Analytics {
  defaultAnalytics ??= createAnalytics();
  return defaultAnalytics;
}

export function trackPageView(details: TrackEventDetails = {}): void {
  analyticsInstance().trackPageView(details);
}

export function trackEvent(name: PublicEventName, details: TrackEventDetails = {}): void {
  analyticsInstance().trackEvent(name, details);
}

export function flush(): Promise<void> {
  return analyticsInstance().flush();
}
