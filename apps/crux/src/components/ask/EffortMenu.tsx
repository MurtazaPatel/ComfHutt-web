"use client";

import { useId, useSyncExternalStore, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import { allowance } from "@/lib/ask/allowance";
import { EFFORTS, effortChoice, type Effort } from "@/lib/ask/effort";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";
import { usePopover } from "./usePopover";

export function useEffort(): Effort {
  return useSyncExternalStore(effortChoice.subscribe, effortChoice.get, effortChoice.server) ?? "medium";
}

/** How long CRUX may think about the next question. It sits inside the box and is kept for this visit. */
export function EffortMenu({ className }: { className?: string }) {
  const chosen = useEffort();
  const { open, setOpen, root, button } = usePopover();
  const id = useId();
  const t = useWords();
  const { label } = t.effort[chosen];
  const today = useSyncExternalStore(allowance.subscribe, allowance.get, allowance.server);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[role=menuitemradio]"));
    items[(items.indexOf(document.activeElement as HTMLElement) + step + items.length) % items.length]?.focus();
  };

  return (
    <div ref={root} className={cn("relative shrink-0", className)}>
      <button ref={button} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={id} aria-label={t.effort.current({ level: label })} onClick={() => setOpen((now) => !now)} className="flex min-h-11 touch-manipulation items-center gap-1 rounded-full px-2.5 text-[13px] font-medium text-crux-text-secondary hover:bg-crux-bg-secondary hover:text-crux-text-primary focus-visible:rounded-full">
        {label}<ChevronDown aria-hidden size={14} className={cn("transition-transform duration-200 motion-reduce:transition-none", !open && "rotate-180")} />
      </button>
      {open && (
        <div id={id} role="menu" aria-label={t.effort.title} onKeyDown={onKeyDown} className="ask-in absolute bottom-[calc(100%+12px)] right-0 z-30 w-[min(264px,calc(100vw-3rem))] rounded-[var(--radius-panel)] border border-crux-border bg-white p-2 text-left shadow-[var(--shadow-premium-lg)]">
          {EFFORTS.map((effort) => (
            <button
              key={effort}
              type="button"
              role="menuitemradio"
              aria-checked={effort === chosen}
              data-first={effort === chosen ? "" : undefined}
              onClick={() => { effortChoice.set(effort); setOpen(false); button.current?.focus(); }}
              className="flex min-h-14 w-full touch-manipulation items-center justify-between gap-3 rounded-[var(--radius-control)] px-3 py-2 text-left hover:bg-crux-green-tint"
            >
              <span><span className="block text-[15px] font-medium leading-5 text-crux-text-primary">{t.effort[effort].label}</span><span className="block text-[13px] leading-5 text-crux-text-secondary">{t.effort[effort].about}{today && today.uses[effort] > 1 && `. ${t.answer.uses({ count: today.uses[effort] })}`}</span></span>
              {effort === chosen && <Check aria-hidden size={18} className="shrink-0 text-crux-green-dark" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
