"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReverification } from "@clerk/nextjs";

export type Role = "owner" | "admin" | "analyst" | "support" | "intern";
export interface Me { email: string; role: Role; may: string[] }
/** What a person may read about a request that did not work. `gone`: this address is not for them, or does not exist. */
export class ApiError extends Error { constructor(message: string, readonly gone = false) { super(message); } }

const errorOf = (status: number, body: unknown) => {
  const said = (body as { error?: { message?: unknown } } | null)?.error?.message;
  return status === 404 && typeof said !== "string" ? new ApiError("This is not open to you.", true) : new ApiError(typeof said === "string" ? said : "This did not work. Try again shortly.");
};
async function ask(path: string, init?: RequestInit): Promise<{ status: number; body: unknown }> {
  const r = await fetch(`/api${path}`, init).catch(() => { throw new ApiError("No connection. Check your internet and try again."); });
  return { status: r.status, body: await r.json().catch(() => null) };
}

export interface Loaded<T> { data: T | null; error: ApiError | null; loading: boolean; reload: () => void }
/** Reads an address, and again when it changes or every `every` ms while the page is in view. The last answer of the same address stays on screen meanwhile. */
export function useApi<T>(path: string | null, every?: number): Loaded<T> {
  const [state, setState] = useState<{ path: string | null; data: T | null; error: ApiError | null; loading: boolean }>({ path, data: null, error: null, loading: true });
  const [turn, setTurn] = useState(0);
  const reload = useCallback(() => setTurn((n) => n + 1), []);
  useEffect(() => {
    if (!path) return;
    const stop = new AbortController();
    const run = async () => {
      try {
        const { status, body } = await ask(path, { signal: stop.signal });
        if (stop.signal.aborted) return;
        if (status !== 200) throw errorOf(status, body);
        setState({ path, data: body as T, error: null, loading: false });
      } catch (error) {
        // Old numbers of the same address may stay beside the message; those of another address may not.
        if (!stop.signal.aborted) setState((s) => ({ path, data: s.path === path ? s.data : null, error: error instanceof ApiError ? error : new ApiError("This did not work."), loading: false }));
      }
    };
    void run();
    const timer = every ? setInterval(() => { if (!document.hidden) void run(); }, every) : undefined;
    return () => { stop.abort(); clearInterval(timer); };
  }, [path, every, turn]);
  // While another address is on its way its numbers are not known: the old ones would stand under the new title.
  const mine = state.path === path;
  return { data: mine ? state.data : null, error: mine ? state.error : null, loading: !mine || state.loading, reload };
}

/**
 * Sends a change. When the server wants a fresh proof of who is there, the sign-in service asks for it in its own window and the change is
 * sent again by itself. Throws ApiError with a sentence for the person.
 */
export function useChange() {
  const send = useCallback((path: string, body: unknown) => ask(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    .then(({ status, body: answer }) => ((answer as { clerk_error?: unknown } | null)?.clerk_error ? (answer as { ok?: undefined }) : { status, body: answer })), []);
  const checked = useReverification(send);
  const latest = useRef(checked);
  useEffect(() => { latest.current = checked; });
  return useCallback(async <T,>(path: string, body: unknown): Promise<T> => {
    let r: unknown;
    try { r = await latest.current(path, body); } catch (error) { throw error instanceof ApiError ? error : new ApiError("You did not confirm that it is you, so nothing was changed."); }
    const { status, body: answer } = r as { status?: number; body?: unknown };
    if (status !== 200) throw errorOf(status ?? 403, answer);
    return answer as T;
  }, []);
}
