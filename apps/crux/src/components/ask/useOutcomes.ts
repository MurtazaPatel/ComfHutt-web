"use client";

import { useEffect, useState } from "react";
import { getFg1DataProvider } from "@/lib/fg1/provider";
import { resultLabel } from "@/lib/fg1/result";

/** Each project's result as the public index has it now, never as it was on the day it was saved or opened. */
export function useOutcomes(): Map<string, string> | null {
  const [outcomes, setOutcomes] = useState<Map<string, string> | null>(null);
  useEffect(() => {
    let gone = false;
    const provider = getFg1DataProvider();
    const read = () => void provider.getIndex().then(({ data, offline }) => {
      if (!gone && !offline) setOutcomes(new Map(data.rows.map((row) => [row.id, resultLabel(row.id, row.m, row.g)])));
    }).catch(() => {});
    read();
    const stop = provider.onIndexChange(read);
    return () => { gone = true; stop(); };
  }, []);
  return outcomes;
}
