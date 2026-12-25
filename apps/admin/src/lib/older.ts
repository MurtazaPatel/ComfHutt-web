"use client";

import { useState } from "react";
import { useApi } from "./api";

/** A list that comes newest first, one page at a time. "Older" asks for the lines before the last id and puts them under the others. */
export function useOlder<T extends { id: number }>(path: string, key: string, size: number) {
  const first = useApi<Record<string, T[]>>(path);
  const [more, setMore] = useState<T[]>([]), [ended, setEnded] = useState(false), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null);
  const start = first.data?.[key], rows = start ? [...start, ...more] : [];
  const older = async () => {
    const last = rows.at(-1);
    if (!last || busy) return;
    setBusy(true); setProblem(null);
    try {
      const r = await fetch(`/api${path}?before=${last.id}`);
      if (!r.ok) throw new Error("not read");
      const next = ((await r.json()) as Record<string, T[]>)[key];
      setMore((m) => [...m, ...next]);
      if (next.length < size) setEnded(true);
    } catch {
      setProblem("The older lines could not be read. Try again shortly.");
    } finally {
      setBusy(false);
    }
  };
  return { first, rows, older, busy, problem, hasOlder: !ended && !!start && start.length === size };
}
