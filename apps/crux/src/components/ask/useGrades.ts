"use client";

import { markTrial } from "@/lib/ask/trial";
import { useCallback, useEffect, useRef, useState } from "react";
import { PublicApiError } from "@/lib/fg1/api";
import { getFg1DataProvider } from "@/lib/fg1/provider";
import type { GradePayload } from "@/lib/fg1/types";

export type GradeState =
  | { status: "loading" }
  | { status: "ready"; payload: GradePayload }
  /** Withdrawn or no longer listed. An earlier grade is never shown in its place. */
  | { status: "absent"; reason: string }
  | { status: "failed" };

const LOADING: GradeState = { status: "loading" };

/** The present stored record of each project. Read again on every open, because a grade can change. */
export function useGrades(ids: readonly string[]): { grade: (id: string) => GradeState; retry: (id: string) => void } {
  const [grades, setGrades] = useState<Record<string, GradeState>>({});
  const asked = useRef(new Set<string>());

  const load = useCallback(async (id: string) => {
    asked.current.add(id);
    const provider = getFg1DataProvider();
    let next: GradeState;
    try {
      if (provider.isOffline) await provider.retryOnline();
      const response = await provider.getGrade(id);
      // The bundled offline copy may be old, so it is not put beside current records.
      next = response.offline ? { status: "failed" } : { status: "ready", payload: markTrial(response.data.payload) };
    } catch (error) {
      next = error instanceof PublicApiError && error.kind === "not_found"
        ? { status: "absent", reason: error.options.retryable ? "Temporarily unavailable while we review its records." : "Not in our records at the moment." }
        : { status: "failed" };
    }
    setGrades((current) => ({ ...current, [id]: next }));
  }, []);

  const wanted = ids.join(",");
  useEffect(() => {
    for (const id of wanted.split(",")) if (id && !asked.current.has(id)) void load(id);
  }, [load, wanted]);

  return {
    grade: (id) => grades[id] ?? LOADING,
    retry: (id) => {
      setGrades((current) => ({ ...current, [id]: LOADING }));
      void load(id);
    },
  };
}
