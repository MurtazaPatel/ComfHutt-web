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
 * The sign-in service asks for a fresh proof in a window of its own, put at the end of the page. A `showModal()` dialog of ours would lie over it
 * and make it unusable, so whoever has one open listens here and steps aside. Told at once and not through a render: our window must be gone
 * before theirs opens, or giving the focus back would take it out of theirs.
 */
export const NOT_CONFIRMED = "You did not confirm that it is you, so nothing was changed.";
type Listener = (open: boolean) => void;
const listeners = new Set<Listener>();
let abandon: (() => void) | null = null;
export const proof = {
  /** `listener(true)` when their window is about to open, `listener(false)` when it is over, whatever came of it. */
  listen(listener: Listener): () => void { listeners.add(listener); return () => { listeners.delete(listener); }; },
  /** The person goes back without their window, for example because it never came. The change is then never sent. */
  giveUp(): void { abandon?.(); },
};
const tell = (open: boolean) => { for (const listener of [...listeners]) listener(open); };

/**
 * Sends a change. When the server wants a fresh proof of who is there, the sign-in service asks for it in its own window and the change is
 * sent again by itself. Throws ApiError with a sentence for the person.
 */
export function useChange() {
  const send = useCallback(async (attempt: { over: boolean }, path: string, body: unknown) => {
    tell(false); // The second time: the proof is there.
    if (attempt.over) throw new ApiError(NOT_CONFIRMED);
    const { status, body: answer } = await ask(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!(answer as { clerk_error?: unknown } | null)?.clerk_error) return { status, body: answer };
    tell(true);
    return answer as { ok?: undefined };
  }, []);
  const checked = useReverification(send);
  const latest = useRef(checked);
  useEffect(() => { latest.current = checked; });
  return useCallback(async <T,>(path: string, body: unknown): Promise<T> => {
    const attempt = { over: false };
    let r: unknown;
    try {
      const left = new Promise<never>((_, reject) => { abandon = () => { attempt.over = true; reject(new ApiError(NOT_CONFIRMED)); }; });
      r = await Promise.race([latest.current(attempt, path, body), left]);
    } catch (error) { throw error instanceof ApiError ? error : new ApiError(NOT_CONFIRMED); } finally { abandon = null; tell(false); }
    const { status, body: answer } = r as { status?: number; body?: unknown };
    if (status !== 200) throw errorOf(status ?? 403, answer);
    return answer as T;
  }, []);
}
