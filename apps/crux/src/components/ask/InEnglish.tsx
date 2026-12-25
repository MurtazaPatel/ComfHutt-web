"use client";

import type { ReactNode } from "react";
import { WordsContext } from "@/lib/ask/words";
import { en } from "@/lib/ask/words/en";

/** For pages that exist in English only and use parts of the chat or the project card. */
export function InEnglish({ children }: { children: ReactNode }) {
  return <WordsContext value={en}>{children}</WordsContext>;
}
