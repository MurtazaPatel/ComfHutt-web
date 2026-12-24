"use client";

import { useCallback, useEffect, useState } from "react";

export type Reading<Value> = { status: "loading" } | { status: "failed" } | { status: "ready"; value: Value };

/** Reads something once `wanted`, and again on `retry`. It lives as long as the screen and is kept nowhere else. */
export function useRead<Value>(read: (signal: AbortSignal) => Promise<Value>, wanted: boolean): { state: Reading<Value>; retry: () => void } {
  const [state, setState] = useState<Reading<Value>>({ status: "loading" });
  const waiting = wanted && state.status === "loading";
  useEffect(() => {
    if (!waiting) return;
    const stop = new AbortController();
    read(stop.signal).then(
      (value) => { if (!stop.signal.aborted) setState({ status: "ready", value }); },
      () => { if (!stop.signal.aborted) setState({ status: "failed" }); },
    );
    return () => stop.abort();
  }, [read, waiting]);
  return { state, retry: useCallback(() => setState({ status: "loading" }), []) };
}
