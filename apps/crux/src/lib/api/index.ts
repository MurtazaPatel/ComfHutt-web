
"use client";

import { useAuth } from "@clerk/nextjs";
import { useCallback, useEffect, useRef } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

interface FetchOptions extends Omit<RequestInit, "headers"> {
  headers?: Record<string, string>;
  skipAuth?: boolean;
  getToken?: () => Promise<string | null>;
  /** For the few reads that write something first, such as a report. */
  limitMs?: number;
}

class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

/** Minimal shape of the Clerk browser global we actually use. Typed rather than
 *  `any` so a rename in Clerk's SDK surfaces at compile time instead of at runtime. */
interface ClerkBrowserGlobal {
  session?: {
    getToken: (opts?: { skipCache?: boolean }) => Promise<string | null>;
  };
}

function clerkGlobal(): ClerkBrowserGlobal | undefined {
  return (globalThis as { Clerk?: ClerkBrowserGlobal }).Clerk;
}

async function getBrowserToken(): Promise<string | null> {
  try {
    const clerk = clerkGlobal();
    if (clerk?.session) {
      return await clerk.session.getToken();
    }
    return null;
  } catch {
    return null;
  }
}

async function refreshAndRetry(
  url: string,
  options: FetchOptions,
): Promise<Response> {
  try {
    const clerk = clerkGlobal();
    if (clerk?.session) {
      const freshToken = await clerk.session.getToken({ skipCache: true });
      const retryHeaders: Record<string, string> = {
        ...options.headers,
        Authorization: `Bearer ${freshToken}`,
      };
      return await fetchOnce(url, { ...options, headers: retryHeaders });
    }
    throw new ApiError(401, "SESSION_EXPIRED", "Session expired. Please sign in again.");
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(401, "UNAUTHORIZED", "Authentication required.");
  }
}

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Whether this request can be safely sent twice.
 *
 * Retrying a failed POST is not free here. `POST /crux/watch/:id` spends one of a
 * user's three Watch credits, and `POST /crux/card/:id` mints a share card with its
 * own token and 90-day expiry. A 5xx or a dropped connection does not tell us
 * whether the server completed the write before failing, so a blind retry can
 * double-spend a credit or leave two live cards for one property. GET and HEAD carry
 * no such cost, so only those are retried on a server error.
 *
 * A transport-level failure (the fetch itself threw — DNS, TLS, connection refused)
 * is different: the request may never have reached the server. We still do not retry
 * a non-idempotent one, because "may never have arrived" is not "did not arrive",
 * and a duplicate charge is worse than an error the user can act on.
 */
function isIdempotent(method: string | undefined): boolean {
  const m = (method ?? "GET").toUpperCase();
  return m === "GET" || m === "HEAD";
}

/** The longest one attempt may take. A write gets longer, because giving up on it leaves its result unknown. */
const READ_LIMIT_MS = 30_000;
const WRITE_LIMIT_MS = 60_000;

/** One attempt, with an end. Without it a server that accepts a request and never answers would spin for good. */
async function fetchOnce(url: string, { limitMs, ...options }: FetchOptions): Promise<Response> {
  const reads = isIdempotent(options.method);
  const limit = AbortSignal.timeout(limitMs ?? (reads ? READ_LIMIT_MS : WRITE_LIMIT_MS));
  try {
    return await fetch(url, { ...options, signal: options.signal ? AbortSignal.any([options.signal, limit]) : limit });
  } catch (err) {
    if (limit.aborted && !options.signal?.aborted) {
      throw new ApiError(408, "TIMEOUT", reads
        ? "This is taking too long. Please try again."
        : "This is taking too long. It may still have gone through, so check before trying again.");
    }
    throw err;
  }
}

async function fetchWithRetry(
  url: string,
  options: FetchOptions,
  retries = 3,
): Promise<Response> {
  const retryable = isIdempotent(options.method);
  const attempts = retryable ? retries : 1;

  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const response = await fetchOnce(url, options);

      if (response.status === 401) {
        return refreshAndRetry(url, options);
      }

      if (response.status >= 500 && attempt < attempts - 1) {
        const backoff = Math.pow(2, attempt) * 1000;
        await delay(backoff);
        continue;
      }

      return response;
    } catch (err) {
      // An abort is the caller's own decision, not a failure to retry around.
      if ((err as Error)?.name === "AbortError") throw err;
      // Nor is a time limit: three long waits in a row would be one very long one.
      if (err instanceof ApiError) throw err;
      if (attempt === attempts - 1) throw err;
      const backoff = Math.pow(2, attempt) * 1000;
      await delay(backoff);
    }
  }

  throw new Error("Max retries exceeded");
}

export async function apiFetch<T = unknown>(
  path: string,
  options: FetchOptions = {},
): Promise<T> {
  const { skipAuth = false, headers: customHeaders = {}, getToken, ...rest } = options;

  const url = `${API_URL}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...customHeaders,
  };

  if (!skipAuth) {
    const resolveToken = getToken ?? getBrowserToken;
    const token = await resolveToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const response = await fetchWithRetry(url, {
    ...rest,
    headers,
    // Carries the anonymous scoring quota cookie cross-origin — safe because
    // the backend's CORS config allowlists specific origins, not "*".
    credentials: "include",
  });

  if (!response.ok) {
    let body: Record<string, unknown> = {};
    try {
      body = await response.json();
    } catch {
      // Response may not be JSON
    }

    const message =
      (typeof body.message === "string" ? body.message : undefined) ||
      (typeof body.error === "string" ? body.error : undefined) ||
      (typeof body.error === "object" && body.error !== null ? (body.error as { message?: string }).message : undefined) ||
      `Request failed with status ${response.status}`;
    const code =
      (typeof body.error === "string" ? body.error : undefined) ||
      (typeof body.error === "object" && body.error !== null ? (body.error as { code?: string }).code : undefined) ||
      response.statusText || "UNKNOWN_ERROR";

    throw new ApiError(response.status, code, message);
  }

  const data = await response.json();
  return data as T;
}

/**
 * Returns a STABLE fetch function — same identity for the life of the component.
 *
 * This previously returned a fresh closure on every render. Anything that put it
 * in a hook dependency array (a useCallback, or an effect that loads data) was
 * therefore re-created on every render, and an effect depending on it would run
 * on every render — set state, re-render, run again. Keeping the identity stable
 * and reading the current token through a ref makes the hook safe to depend on,
 * which is the only way data-loading effects can use it at all.
 */
export function useApiFetch() {
  const { getToken } = useAuth();
  const getTokenRef = useRef(getToken);

  useEffect(() => {
    getTokenRef.current = getToken;
  }, [getToken]);

  return useCallback(function api<T = unknown>(
    path: string,
    options: FetchOptions = {},
  ): Promise<T> {
    return apiFetch<T>(path, {
      ...options,
      getToken: () => getTokenRef.current(),
    });
  }, []);
}

export function useCruxApi() {
  const api = useApiFetch();
  return { api };
}

export { ApiError };