"use client";

import { useEffect, useMemo, useState } from "react";
import { getFg1DataProvider } from "@/lib/fg1/provider";
import { useWords } from "@/lib/ask/words";
import { resultLabel, shortResult } from "@/lib/fg1/result";
import type { PublicIndexRow } from "@/lib/fg1/types";

/** Each project's result as the public index has it now, never as it was on the day it was saved or opened. */
export function useOutcomes(): Map<string, { label: string; short: string }> | null {
  const t = useWords();
  const [rows, setRows] = useState<PublicIndexRow[] | null>(null);
  useEffect(() => {
    let gone = false;
    const provider = getFg1DataProvider();
    const read = () => void provider.getIndex().then(({ data, offline }) => {
      if (!gone && !offline) setRows(data.rows);
    }).catch(() => {});
    read();
    const stop = provider.onIndexChange(read);
    return () => { gone = true; stop(); };
  }, []);
  return useMemo(() => rows && new Map(rows.map((row) => [row.id, { label: resultLabel(row.id, row.m, row.g, t), short: shortResult(row.id, row.m, row.g, t) }])), [rows, t]);
}
