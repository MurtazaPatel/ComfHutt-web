import type { PublicEvent, PublicIndex, PublicStats } from "./types";
import {
  applyScorecardRulesToGrade,
  applyScorecardRulesToIndex,
  applyScorecardRulesToStats,
} from "./sunset";
import {
  isValidProjectId,
  parseCityCounts,
  parseGradeResponse,
  parsePublicIndex,
  parsePublicStats,
  sanitizePublicEvent,
  type CityCount,
  type GradeResponse,
} from "./validation";

export type ApiErrorKind =
  | "configuration"
  | "validation"
  | "timeout"
  | "aborted"
  | "network"
  | "not_found"
  | "rate_limited"
  | "http";

/** Public-safe error. It never carries request bodies, emails or raw fetch errors. */
export class PublicApiError extends Error {
  readonly name = "PublicApiError";

  constructor(
    readonly kind: ApiErrorKind,
    message: string,
    readonly options: {
      status?: number;
      code?: string;
      reasonCode?: string;
      retryable: boolean;
    },
  ) {
    super(message);
  }
}

export interface ApiRequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface GradeRequestOptions extends ApiRequestOptions {
  /** The provider passes the index flag; direct callers still get the time-based sunset. */
  scorecardLive?: boolean;
  nowMs?: number;
}

export interface WaitlistInput {
  city: string;
  email: string;
  consent: boolean;
}

export type NotifyInput = (
  | { project_id: string; query?: never }
  | { query: string; project_id?: never }
) & { email: string; consent: boolean };

export interface FeedbackInput {
  page: string;
  project_id?: string;
  reaction: "useful" | "confusing" | "wrong";
  text?: string;
  email?: string;
  consent?: boolean;
}

export interface WriteResult {
  ok: true;
}

export interface EventWriteResult extends WriteResult {
  accepted: number;
  dropped: number;
}

export interface PublicApiClientOptions {
  baseUrl?: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

interface ApiPayload {
  status: number;
  body: unknown;
}

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@.]+(\.[^\s@.]+)+$/;
const CITY_RE = /^\p{L}[\p{L} -]*\p{L}$/u;

function configuredBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? "";
}

/** NEXT_PUBLIC_API_URL includes /api; FG1 routes live below /cgm21/public. */
export function resolvePublicApiBase(baseUrl: string = configuredBaseUrl()): string {
  const normalized = baseUrl.trim().replace(/\/+$/, "");
  if (!normalized.endsWith("/api")) {
    throw new PublicApiError(
      "configuration",
      "CRUX is not configured correctly. Please try again later.",
      { retryable: false, code: "CGM21_BAD_API_URL" },
    );
  }
  if (/[?#]/.test(normalized) || (!normalized.startsWith("/") && !/^https?:\/\//i.test(normalized))) {
    throw new PublicApiError(
      "configuration",
      "CRUX is not configured correctly. Please try again later.",
      { retryable: false, code: "CGM21_BAD_API_URL" },
    );
  }
  return `${normalized}/cgm21/public`;
}

export function publicApiEndpoint(path: string, baseUrl?: string): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${resolvePublicApiBase(baseUrl)}${suffix}`;
}

function validationError(message: string): never {
  throw new PublicApiError("validation", message, { retryable: false, code: "CGM21_INVALID_INPUT" });
}

function normalizeEmail(value: string): string {
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) validationError("Enter a valid email address.");
  return email;
}

function requireConsent(consent: boolean): void {
  if (consent !== true) validationError("Please tick the consent box.");
}

function normalizeCity(city: string): string {
  const normalized = city.trim().replace(/\s+/g, " ");
  if (normalized.length < 2 || normalized.length > 60 || !CITY_RE.test(normalized)) {
    validationError("Enter a city name using letters, spaces and hyphens.");
  }
  return normalized;
}

function errorCode(body: unknown): { code?: string; reasonCode?: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return {};
  const error = (body as Record<string, unknown>).error;
  const reasonCode = (body as Record<string, unknown>).reason_code;
  if (typeof error !== "object" || error === null || Array.isArray(error)) {
    return { reasonCode: typeof reasonCode === "string" ? reasonCode : undefined };
  }
  const code = (error as Record<string, unknown>).code;
  return {
    code: typeof code === "string" ? code : undefined,
    reasonCode: typeof reasonCode === "string" ? reasonCode : undefined,
  };
}

function httpError(status: number, body: unknown): PublicApiError {
  const { code, reasonCode } = errorCode(body);
  if (status === 404) {
    const unavailable = code === "unavailable";
    return new PublicApiError(
      "not_found",
      unavailable ? "This project is temporarily unavailable." : "This project is not in our records yet.",
      { status, code, reasonCode, retryable: unavailable },
    );
  }
  if (status === 429) {
    return new PublicApiError("rate_limited", "Too many requests. Please try again shortly.", {
      status,
      code,
      retryable: true,
    });
  }
  if (status === 400 || status === 413 || status === 422) {
    return new PublicApiError("validation", "Please check the details and try again.", {
      status,
      code,
      retryable: false,
    });
  }
  return new PublicApiError("http", "CRUX is temporarily unavailable. Please try again shortly.", {
    status,
    code,
    retryable: status >= 500 || status === 408,
  });
}

export class Cgm21PublicApi {
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch | undefined;
  private readonly timeoutMs: number;

  constructor(options: PublicApiClientOptions = {}) {
    // Resolve lazily through createPublicApiClient/publicApi so tests and fixture mode need no API env.
    this.baseUrl = options.baseUrl === undefined ? "" : resolvePublicApiBase(options.baseUrl);
    this.fetchFn = options.fetchFn;
    this.timeoutMs = options.timeoutMs ?? 8_000;
  }

  private base(): string {
    return this.baseUrl || resolvePublicApiBase();
  }

  private async request(
    path: string,
    init: { method?: "GET" | "POST"; body?: unknown; options?: ApiRequestOptions; allow404?: boolean } = {},
  ): Promise<ApiPayload> {
    const fetchImpl = this.fetchFn ?? globalThis.fetch;
    if (typeof fetchImpl !== "function") {
      throw new PublicApiError("network", "CRUX cannot connect right now. Please try again.", {
        retryable: true,
        code: "CGM21_FETCH_UNAVAILABLE",
      });
    }
    const controller = new AbortController();
    const externalSignal = init.options?.signal;
    let timedOut = false;
    const abort = () => controller.abort();
    if (externalSignal?.aborted) controller.abort();
    externalSignal?.addEventListener("abort", abort, { once: true });
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, init.options?.timeoutMs ?? this.timeoutMs);

    let response: Response;
    try {
      response = await fetchImpl(`${this.base()}${path}`, {
        method: init.method ?? "GET",
        headers: init.body === undefined ? { Accept: "application/json" } : {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        signal: controller.signal,
      });
    } catch {
      if (timedOut) {
        throw new PublicApiError("timeout", "The request took too long. Please try again.", {
          retryable: true,
          code: "CGM21_TIMEOUT",
        });
      }
      if (externalSignal?.aborted) {
        throw new PublicApiError("aborted", "The request was cancelled.", {
          retryable: true,
          code: "CGM21_ABORTED",
        });
      }
      throw new PublicApiError("network", "CRUX cannot connect right now. Please try again.", {
        retryable: true,
        code: "CGM21_NETWORK",
      });
    } finally {
      clearTimeout(timeout);
      externalSignal?.removeEventListener("abort", abort);
    }

    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      if (response.ok || (init.allow404 && response.status === 404)) {
        throw new PublicApiError("http", "CRUX returned an unreadable response. Please try again.", {
          status: response.status,
          code: "CGM21_BAD_RESPONSE",
          retryable: true,
        });
      }
    }
    if (!response.ok && !(init.allow404 && response.status === 404)) throw httpError(response.status, body);
    return { status: response.status, body };
  }

  async getIndex(options: ApiRequestOptions & { nowMs?: number } = {}): Promise<PublicIndex> {
    const { body } = await this.request("/index", { options });
    try {
      return applyScorecardRulesToIndex(parsePublicIndex(body), options.nowMs);
    } catch {
      throw new PublicApiError("http", "CRUX returned invalid public data. Please try again.", {
        code: "CGM21_INVALID_RESPONSE",
        retryable: true,
      });
    }
  }

  async getGrade(projectId: string, options: GradeRequestOptions = {}): Promise<GradeResponse> {
    if (!isValidProjectId(projectId)) validationError("This project link is invalid.");
    const { status, body } = await this.request(`/grade/${encodeURIComponent(projectId)}`, {
      options,
      allow404: true,
    });
    const code = errorCode(body).code;
    if (status === 404 && code !== "not_graded") throw httpError(status, body);
    try {
      const grade = parseGradeResponse(body, status === 404);
      if (grade.payload.project.project_id !== projectId) throw new TypeError("Mismatched project grade");
      return applyScorecardRulesToGrade(grade, options.scorecardLive ?? true, options.nowMs);
    } catch {
      throw new PublicApiError("http", "CRUX returned invalid grade data. Please try again.", {
        status,
        code: "CGM21_INVALID_RESPONSE",
        retryable: true,
      });
    }
  }

  async getStats(options: ApiRequestOptions & { nowMs?: number } = {}): Promise<PublicStats> {
    const { body } = await this.request("/stats", { options });
    try {
      return applyScorecardRulesToStats(parsePublicStats(body), options.nowMs);
    } catch {
      throw new PublicApiError("http", "CRUX returned invalid public statistics. Please try again.", {
        code: "CGM21_INVALID_RESPONSE",
        retryable: true,
      });
    }
  }

  async getCityCounts(options: ApiRequestOptions = {}): Promise<CityCount[]> {
    const { body } = await this.request("/waitlist/cities", { options });
    try {
      return parseCityCounts(body);
    } catch {
      throw new PublicApiError("http", "CRUX returned invalid city counts. Please try again.", {
        code: "CGM21_INVALID_RESPONSE",
        retryable: true,
      });
    }
  }

  async postWaitlist(input: WaitlistInput, options: ApiRequestOptions = {}): Promise<WriteResult> {
    const body = { city: normalizeCity(input.city), email: normalizeEmail(input.email), consent: input.consent };
    requireConsent(body.consent);
    const result = await this.request("/waitlist", { method: "POST", body, options });
    return parseWriteResult(result.body);
  }

  async postNotify(input: NotifyInput, options: ApiRequestOptions = {}): Promise<WriteResult> {
    let target: { project_id: string } | { query: string };
    if ("project_id" in input && input.project_id !== undefined) {
      if (!isValidProjectId(input.project_id)) validationError("This project link is invalid.");
      target = { project_id: input.project_id };
    } else {
      const query = "query" in input && typeof input.query === "string" ? input.query.trim().replace(/\s+/g, " ") : "";
      if (query.length < 2 || query.length > 80) validationError("Enter a topic between 2 and 80 characters.");
      target = { query };
    }
    const body = { ...target, email: normalizeEmail(input.email), consent: input.consent };
    requireConsent(body.consent);
    const result = await this.request("/notify", { method: "POST", body, options });
    return parseWriteResult(result.body);
  }

  async postFeedback(input: FeedbackInput, options: ApiRequestOptions = {}): Promise<WriteResult> {
    const page = input.page.trim().split(/[?#]/)[0].slice(0, 200);
    if (!page) validationError("A feedback page is required.");
    if (input.project_id !== undefined && !isValidProjectId(input.project_id)) validationError("This project link is invalid.");
    if (input.text !== undefined && input.text.length > 500) validationError("Feedback is limited to 500 characters.");
    const email = input.email?.trim() ? normalizeEmail(input.email) : undefined;
    if (email) requireConsent(input.consent === true);
    const body = {
      page,
      project_id: input.project_id,
      reaction: input.reaction,
      text: input.text?.trim() || undefined,
      email,
      consent: email ? true : undefined,
    };
    const result = await this.request("/feedback", { method: "POST", body, options });
    return parseWriteResult(result.body);
  }

  async postEvents(events: PublicEvent[], options: ApiRequestOptions = {}): Promise<EventWriteResult> {
    if (events.length > 50) validationError("At most 50 events can be sent at once.");
    const safeEvents = events.map(sanitizePublicEvent);
    if (safeEvents.some((event) => event === null)) validationError("An analytics event is invalid.");
    const { body } = await this.request("/events", { method: "POST", body: safeEvents, options });
    if (typeof body !== "object" || body === null) validationError("CRUX returned an invalid events response.");
    const record = body as Record<string, unknown>;
    if (record.ok !== true || typeof record.accepted !== "number" || typeof record.dropped !== "number") {
      throw new PublicApiError("http", "CRUX returned an invalid events response.", {
        code: "CGM21_INVALID_RESPONSE",
        retryable: true,
      });
    }
    return { ok: true, accepted: record.accepted, dropped: record.dropped };
  }
}

function parseWriteResult(body: unknown): WriteResult {
  if (typeof body === "object" && body !== null && (body as Record<string, unknown>).ok === true) return { ok: true };
  throw new PublicApiError("http", "CRUX returned an invalid response. Please try again.", {
    code: "CGM21_INVALID_RESPONSE",
    retryable: true,
  });
}

export function createPublicApiClient(options: PublicApiClientOptions = {}): Cgm21PublicApi {
  return new Cgm21PublicApi(options);
}

let defaultClient: Cgm21PublicApi | undefined;
function client(): Cgm21PublicApi {
  defaultClient ??= createPublicApiClient();
  return defaultClient;
}

/** Lazy default client: importing this module never requires environment or network. */
export const publicApi = {
  getIndex: (options?: ApiRequestOptions & { nowMs?: number }) => client().getIndex(options),
  getGrade: (projectId: string, options?: GradeRequestOptions) => client().getGrade(projectId, options),
  getStats: (options?: ApiRequestOptions & { nowMs?: number }) => client().getStats(options),
  getCityCounts: (options?: ApiRequestOptions) => client().getCityCounts(options),
  postWaitlist: (input: WaitlistInput, options?: ApiRequestOptions) => client().postWaitlist(input, options),
  postNotify: (input: NotifyInput, options?: ApiRequestOptions) => client().postNotify(input, options),
  postFeedback: (input: FeedbackInput, options?: ApiRequestOptions) => client().postFeedback(input, options),
  postEvents: (events: PublicEvent[], options?: ApiRequestOptions) => client().postEvents(events, options),
};
