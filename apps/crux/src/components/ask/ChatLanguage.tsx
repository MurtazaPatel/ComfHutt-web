"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { activeWords, startLanguage, subscribeLanguage } from "@/lib/ask/language";
import { rememberTexts, type RecordTexts } from "@/lib/ask/texts";
import { WordsContext, type Words } from "@/lib/ask/words";

/** The chat in the language its page came in, until someone switches. */
export function ChatLanguage({ first, records, children }: { first: Words; records: RecordTexts[]; children: ReactNode }) {
  // Before anything below is drawn, so the first paint, on the server too, is already in the right language.
  useState(() => {
    records.forEach(rememberTexts);
    if (typeof window !== "undefined") startLanguage(first);
    return null;
  });
  const words = useSyncExternalStore(subscribeLanguage, () => activeWords() ?? first, () => first);
  return <WordsContext value={words}>{children}</WordsContext>;
}
