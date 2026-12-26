"use client";

import { useId, useSyncExternalStore, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import { formatDate } from "@/components/fg1/format";
import { allowance, highMonth, noHighLeft } from "@/lib/ask/allowance";
import { EFFORTS, effortChoice, effortFor, type Effort } from "@/lib/ask/effort";
import { usage } from "@/lib/ask/usage";
import { useWords } from "@/lib/ask/words";
import { live } from "@/lib/live/live";
import { cn } from "@/lib/utils";
import { UsageLink } from "./UsageLink";
import { usePopover } from "./usePopover";

/**
 * Their own choice, and what it comes to while staff have switched levels off or no High question is left this month. The choice itself is never
 * changed, so it holds again as soon as its level is there. `level` is null while every level is off: the server then answers from the records only.
 */
function useLevels() {
  const wanted = useSyncExternalStore(effortChoice.subscribe, effortChoice.get, effortChoice.server) ?? "medium";
  const { efforts } = useSyncExternalStore(live.subscribe, live.get, live.server);
  const high = useSyncExternalStore(allowance.subscribe, highMonth.get, highMonth.server);
  const used = noHighLeft(high) && efforts?.high !== false;
  const open = used ? { instant: true, medium: true, ...efforts, high: false } : efforts;
  return { wanted, efforts, high, used, level: effortFor(wanted, open) };
}
/** The level the next question is asked with. */
export function useEffort(): Effort {
  const { wanted, level } = useLevels();
  return level ?? wanted;
}

/** Under the box, to someone who chose High when none is left: what is used instead, and when High is back. */
export function HighGone() {
  const { wanted, level, high, used } = useLevels();
  const t = useWords();
  if (wanted !== "high" || !used || !high || !level) return null;
  const chosen = t.effort[level].label;
  return (
    <p role="status" className="ask-in mt-2 text-center text-[13px] leading-5 text-crux-text-secondary">
      {high.signIn ? t.usage.movedSignIn({ level: chosen }) : t.usage.moved({ level: chosen, date: formatDate(high.resetsAt, t) })}{" "}
      <UsageLink className="-my-3 inline-block py-3" />
    </p>
  );
}

/** How long CRUX may think about the next question. It sits inside the box and is kept for this visit. */
export function EffortMenu({ className }: { className?: string }) {
  const { level: chosen, efforts, high, used } = useLevels();
  const { open, setOpen, root, button } = usePopover();
  const id = useId();
  const t = useWords();
  const label = chosen ? t.effort[chosen].label : t.effort.recordsOnly;
  const today = useSyncExternalStore(allowance.subscribe, allowance.get, allowance.server);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[role=menuitemradio], [role=menuitem]"));
    items[(items.indexOf(document.activeElement as HTMLElement) + step + items.length) % items.length]?.focus();
  };

  return (
    <div ref={root} className={cn("relative shrink-0", className)}>
      <button ref={button} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={id} aria-label={t.effort.current({ level: label })} onClick={() => { if (!open) { void live.refresh(); void usage.refresh(); } setOpen((now) => !now); }} className="flex min-h-11 touch-manipulation items-center gap-1 rounded-full px-2.5 text-[13px] font-medium text-crux-text-secondary hover:bg-crux-bg-secondary hover:text-crux-text-primary focus-visible:rounded-full">
        {label}<ChevronDown aria-hidden size={14} className={cn("transition-transform duration-200 motion-reduce:transition-none", !open && "rotate-180")} />
      </button>
      {open && (
        <div id={id} role="menu" aria-label={t.effort.title} onKeyDown={onKeyDown} className="ask-in absolute bottom-[calc(100%+12px)] right-0 z-30 w-[min(264px,calc(100vw-3rem))] rounded-[var(--radius-panel)] border border-crux-border bg-white p-2 text-left shadow-[var(--shadow-premium-lg)]">
          {EFFORTS.map((effort, index) => {
            const off = efforts?.[effort] === false;
            const gone = effort === "high" && used;
            const resting = off || gone;
            const month = effort === "high" ? high : null;
            const about = off ? t.effort.resting
              : gone && month ? (month.signIn ? t.usage.signInToUse : t.usage.noneThisMonth({ date: formatDate(month.resetsAt, t) }))
                : [t.effort[effort].about, ...(today && today.uses[effort] > 1 ? [t.answer.uses({ count: today.uses[effort] })] : []), ...(month?.left ? [t.usage.leftThisMonth({ count: month.left })] : [])].join(". ");
            return <button
              key={effort}
              type="button"
              role="menuitemradio"
              aria-checked={effort === chosen}
              aria-disabled={resting || undefined}
              data-first={effort === chosen || (!chosen && index === 0) ? "" : undefined}
              onClick={() => { if (resting) return; effortChoice.set(effort); setOpen(false); button.current?.focus(); }}
              className={cn("flex min-h-14 w-full touch-manipulation items-center justify-between gap-3 rounded-[var(--radius-control)] px-3 py-2 text-left", resting ? "cursor-default" : "hover:bg-crux-green-tint")}
            >
              <span><span className={cn("block text-[15px] font-medium leading-5", resting ? "text-crux-text-secondary" : "text-crux-text-primary")}>{t.effort[effort].label}</span><span className="block text-[13px] leading-5 text-crux-text-secondary">{about}</span></span>
              {effort === chosen && <Check aria-hidden size={18} className="shrink-0 text-crux-green-dark" />}
            </button>;
          })}
          {!chosen && <p className="px-3 pb-2 pt-1 text-[13px] leading-5 text-crux-text-secondary">{t.effort.allResting}</p>}
          <UsageLink role="menuitem" onOpen={() => setOpen(false)} className="mt-1 flex min-h-11 items-center border-t border-crux-line px-3" />
        </div>
      )}
    </div>
  );
}
