"use client";

import { useState } from "react";
import { LANGUAGES, tagOf, type LanguageTag } from "@/lib/ask/language";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";

export interface LanguageSwitchProps {
  onLanguage: (tag: LanguageTag) => Promise<void>;
}

/** Both languages, each written in its own script. */
export function LanguageSwitch({ onLanguage }: LanguageSwitchProps) {
  const t = useWords();
  const now = tagOf(t);
  const [going, setGoing] = useState<LanguageTag | null>(null);
  return (
    <div role="group" aria-label={t.language.choose} className="flex rounded-full bg-crux-bg-secondary p-0.5">
      {LANGUAGES.map(({ tag, name }) => (
        <button
          key={tag}
          type="button"
          lang={tag}
          aria-pressed={now === tag}
          aria-busy={going === tag}
          onClick={() => {
            if (now === tag || going) return;
            setGoing(tag);
            void onLanguage(tag).finally(() => setGoing(null));
          }}
          className={cn("min-h-11 flex-1 touch-manipulation rounded-full px-3 text-[14px] transition-colors duration-150 focus-visible:rounded-full motion-reduce:transition-none",
            (going ?? now) === tag ? "bg-white font-medium text-crux-text-primary shadow-[var(--shadow-premium-sm)]" : "text-crux-text-secondary hover:text-crux-text-primary")}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

/** For the bar at the top, where there is room for one name: the language a tap brings. */
export function LanguageButton({ onLanguage, className }: LanguageSwitchProps & { className?: string }) {
  const now = tagOf(useWords());
  const [going, setGoing] = useState(false);
  const other = LANGUAGES.find(({ tag }) => tag !== now)!;
  return (
    <button type="button" lang={other.tag} aria-busy={going} onClick={() => { if (!going) { setGoing(true); void onLanguage(other.tag).finally(() => setGoing(false)); } }} className={cn("min-h-11 touch-manipulation items-center rounded-full px-2.5 text-[14px] text-crux-text-secondary transition-colors duration-150 hover:bg-crux-bg-secondary hover:text-crux-text-primary focus-visible:rounded-full motion-reduce:transition-none", going && "text-crux-text-muted", className)}>
      {other.name}
    </button>
  );
}
