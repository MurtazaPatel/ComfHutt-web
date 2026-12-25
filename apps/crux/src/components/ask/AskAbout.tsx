"use client";

import { createContext, useContext } from "react";
import type { QuoteAbout } from "@/lib/ask/agent";
import { makeQuote, type Quote } from "@/lib/ask/quote";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";

/** Set by the chat while typed questions are on. Without it none of the buttons below exist. */
export const AskAboutContext = createContext<((quote: Quote) => void) | null>(null);

/**
 * "Ask CRUX" for something that cannot be selected as text: a letter, a score, a check. It puts the thing beside
 * the question box and sends nothing. Always there on touch; with a mouse it shows on hover and on focus. The
 * element around it needs the class `group/ask`.
 */
export function AskAbout({ label, about, projectId, className }: { label: string; about: QuoteAbout; projectId: string | null; className?: string }) {
  const attach = useContext(AskAboutContext);
  const t = useWords();
  if (!attach) return null;
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        const quote = makeQuote(label, about, projectId);
        if (quote) attach(quote);
      }}
      className={cn(
        "inline-flex min-h-11 shrink-0 touch-manipulation items-center rounded-full px-3 text-[13px] font-medium text-crux-green-dark transition-opacity duration-150 hover:bg-white focus-visible:rounded-full focus-visible:opacity-100 motion-reduce:transition-none",
        "[@media(hover:hover)_and_(pointer:fine)]:opacity-0 group-hover/ask:opacity-100! group-focus-within/ask:opacity-100!",
        className,
      )}
    >
      <span aria-hidden>{t.common.askCrux}</span><span className="sr-only">{t.common.askCruxAbout({ subject: label })}</span>
    </button>
  );
}
