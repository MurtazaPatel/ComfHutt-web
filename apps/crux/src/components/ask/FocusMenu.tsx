"use client";

import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";
import { usePopover } from "./usePopover";

type Item = { id: string; name: string };
const ROW = "flex min-h-11 w-full items-center rounded-[var(--radius-control)] px-3 py-2 text-left text-[14px] leading-5 text-crux-text-primary hover:bg-crux-green-tint";

/** Which project the conversation is about, always in sight, and the place to change it or compare it. */
export function FocusMenu({ current, others, onSwitch, onCompare }: {
  current: Item | null;
  others: Item[];
  onSwitch: (item: Item) => void;
  onCompare: (item: Item) => void;
}) {
  const { open, setOpen, root, button } = usePopover();
  const t = useWords();
  const id = useId();

  if (!current && others.length === 0) return null;
  const pick = (action: (item: Item) => void, item: Item) => { setOpen(false); action(item); };
  return (
    <div ref={root} className="relative min-w-0 max-w-[48%] shrink-0">
      <button ref={button} type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((now) => !now)} className="flex min-h-11 w-full touch-manipulation items-center gap-1.5 rounded-full bg-crux-green-tint py-1 pl-4 pr-3 text-left text-[13px] font-medium leading-4 text-crux-green-deep focus-visible:rounded-full">
        <span className="min-w-0 truncate" title={current?.name}>{current ? <><span className="sr-only">{t.focus.askingAbout({ project: current.name })}</span><span aria-hidden>{current.name}</span></> : t.focus.choose}</span>
        <ChevronDown aria-hidden size={14} className={cn("shrink-0 transition-transform duration-200 motion-reduce:transition-none", !open && "rotate-180")} />
      </button>
      {open && (
        <div id={id} role="group" aria-label={t.focus.title} className="ask-in absolute bottom-[calc(100%+8px)] left-0 z-30 max-h-[50svh] w-[min(320px,calc(100vw-2rem))] overflow-y-auto rounded-[var(--radius-panel)] border border-crux-border bg-white p-2 shadow-[var(--shadow-premium-lg)]">
          {others.length === 0 && <p data-first tabIndex={-1} className="px-3 py-2 text-[14px] leading-5 text-crux-text-secondary outline-none">{t.focus.empty}</p>}
          {others.length > 0 && <p className="px-3 py-1.5 text-[12px] font-medium text-crux-text-secondary">{current ? t.focus.switchTo : t.focus.askAbout}</p>}
          {others.map((item, index) => <button key={item.id} type="button" data-first={index === 0 ? "" : undefined} onClick={() => pick(onSwitch, item)} className={ROW}>{item.name}</button>)}
          {current && others.length > 0 && (
            <>
              <p className="mt-2 border-t border-crux-line px-3 pb-1.5 pt-3 text-[12px] font-medium text-crux-text-secondary">{t.focus.compareWith({ project: current.name })}</p>
              {others.map((item) => <button key={item.id} type="button" onClick={() => pick(onCompare, item)} className={ROW}>{item.name}</button>)}
            </>
          )}
        </div>
      )}
    </div>
  );
}
