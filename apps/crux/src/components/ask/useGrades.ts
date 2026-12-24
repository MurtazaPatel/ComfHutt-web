"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PublicApiError } from "@/lib/fg1/api";
import { getFg1DataProvider } from "@/lib/fg1/provider";
import { readGrade } from "@/lib/ask/grades";
import { shownPayload } from "@/lib/ask/shown";
import { useWords } from "@/lib/ask/words";
import type { GradePayload } from "@/lib/fg1/types";

export type GradeState =
  | { status: "loading" }
  | { status: "ready"; payload: GradePayload }
  /** Withdrawn or no longer listed. An earlier grade is never shown in its place. */
  | { status: "absent"; reason: string }
  | { status: "failed" };

type Read = Exclude<GradeState, { status: "absent" }> | { status: "absent"; hidden: boolean };

const LOADING: Read = { status: "loading" };

/** The present stored record of each project. Read again on every open, because a grade can change. */
export function useGrades(ids: readonly string[]): { grade: (id: string) => GradeState; retry: (id: string) => void } {
  const t = useWords();
  const [grades, setGrades] = useState<Record<string, Read>>({});
  const asked = useRef(new Set<string>());

  const load = useCallback(async (id: string) => {
    asked.current.add(id);
    const provider = getFg1DataProvider();
    let next: Read;
    try {
      if (provider.isOffline) await provider.retryOnline();
      const response = await readGrade(id);
      // The bundled offline copy may be old, so it is not put beside current records.
      next = response.offline ? { status: "failed" } : { status: "ready", payload: response.payload };
    } catch (error) {
      next = error instanceof PublicApiError && error.kind === "not_found"
        ? { status: "absent", hidden: Boolean(error.options.retryable) }
        : { status: "failed" };
    }
    setGrades((current) => ({ ...current, [id]: next }));
  }, []);

  const wanted = ids.join(",");
  useEffect(() => {
    for (const id of wanted.split(",")) if (id && !asked.current.has(id)) void load(id);
  }, [load, wanted]);

  return {
    grade: (id) => {
      const read = grades[id] ?? LOADING;
      if (read.status === "ready") return { status: "ready", payload: shownPayload(read.payload, t) };
      return read.status === "absent" ? { status: "absent", reason: read.hidden ? t.kept.absentForNow : t.kept.absent } : read;
    },
    retry: (id) => {
      setGrades((current) => ({ ...current, [id]: LOADING }));
      void load(id);
    },
  };
}
