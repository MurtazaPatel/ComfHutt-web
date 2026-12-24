"use client";

import { useLayoutEffect, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, Check, ChevronDown, Search } from "lucide-react";
import { CHECK_ORDER } from "@/components/fg1/format";
import { leadAndRest, needChoice, NEEDS, orderPoints } from "@/lib/ask/starts";
import { useWords } from "@/lib/ask/words";
import type { GradePayload, StartingPoint } from "@/lib/fg1/types";
import { cn } from "@/lib/utils";
import { AskAbout } from "./AskAbout";
import { prefersReducedMotion } from "./useThreadScroll";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function useNeed() {
  return useSyncExternalStore(needChoice.subscribe, needChoice.get, needChoice.server);
}

export function Tone({ tone, about }: { tone: StartingPoint["tone"]; about: string }) {
  const t = useWords();
  const Icon = tone === "reassuring" ? Check : Search;
  return (
    <p className="flex items-center gap-2 text-[13px] leading-5 text-crux-text-secondary">
      <span aria-hidden className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-crux-green-dark", tone === "reassuring" ? "bg-crux-green-tint" : "border border-crux-green-dark")}><Icon size={13} strokeWidth={2.5} /></span>
      <span><strong className="font-semibold text-crux-text-primary">{t.starts.tones[tone]}</strong>, {about}</span>
    </p>
  );
}

function PointCard({ point, checkName, projectId, onAsk }: { point: StartingPoint; checkName: string; projectId: string; onAsk: (question: string) => void }) {
  const t = useWords();
  const [open, setOpen] = useState(false);
  const [lead, rest] = leadAndRest(point.saw);
  return (
    <div className="group/ask rounded-[var(--radius-card)] border border-crux-border bg-white p-4 sm:p-5">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <Tone tone={point.tone} about={checkName} />
        <AskAbout label={point.saw} about={{ type: "check", check_id: point.check_id }} projectId={projectId} className="-mr-2 hover:bg-crux-green-tint" />
      </div>
      <h3 className="mt-1 text-[17px] font-semibold leading-6 text-crux-text-primary">{lead}</h3>
      {rest && <p className="mt-1.5 text-[15px] leading-6 text-crux-text-primary">{rest}</p>}
      <p className="mt-1.5 text-[15px] leading-6 text-crux-text-secondary">{point.why}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-5">
        <button type="button" onClick={() => onAsk(point.ask_crux)} className="inline-flex min-h-11 touch-manipulation items-center gap-2 text-left text-[15px] font-medium leading-5 text-crux-green-dark underline-offset-4 hover:underline">
          {point.ask_crux}<ArrowRight aria-hidden size={16} className="shrink-0" />
        </button>
        {point.ask_builder && (
          <button type="button" aria-expanded={open} onClick={() => setOpen((now) => !now)} className="inline-flex min-h-11 touch-manipulation items-center gap-1.5 text-left text-[14px] text-crux-text-secondary hover:text-crux-text-primary">
            {t.starts.forBuilder}<ChevronDown aria-hidden size={15} className={cn("transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} />
          </button>
        )}
      </div>
      {open && <p className="ask-in mt-1 rounded-[var(--radius-control)] bg-crux-bg-secondary px-4 py-3 text-[15px] leading-6 text-crux-text-primary">{point.ask_builder}</p>}
    </div>
  );
}

/** The top three places to begin, in reading order. They come from the stored record and are questions, not verdicts. */
export function StartingPoints({ payload, onAsk, className }: { payload: GradePayload; onAsk: (question: string) => void; className?: string }) {
  const t = useWords();
  const need = useNeed();
  const list = useRef<HTMLOListElement>(null);
  const before = useRef<Map<string, number> | null>(null);
  const points = payload.starting_points ?? [];
  const shown = orderPoints(points, need);

  const places = () => new Map(Array.from(list.current?.children ?? [], (item) => [(item as HTMLElement).dataset.point ?? "", item.getBoundingClientRect().top]));

  // Cards that stay glide to their new place; a new one fades in. Nothing around the list moves.
  useIsoLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    if (!from || prefersReducedMotion()) return;
    const to = places();
    for (const item of Array.from(list.current?.children ?? []) as HTMLElement[]) {
      const id = item.dataset.point ?? "";
      const old = from.get(id);
      const moved = old === undefined ? null : old - (to.get(id) ?? old);
      if (moved === 0) continue;
      item.animate?.(moved === null ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: `translateY(${moved}px)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
    }
  }, [need]);

  if (points.length === 0) return null;
  const checkName = (id: StartingPoint["check_id"]) => payload.checks.find((check) => check.check_id === id)?.name ?? CHECK_ORDER.find((code) => code === id) ?? "";
  return (
    <section id="where-to-start" aria-labelledby="where-to-start-title" className={cn("scroll-mt-4", className)}>
      <h2 id="where-to-start-title" tabIndex={-1} className="text-xl font-semibold text-crux-text-primary outline-none">{t.starts.title}</h2>
      <p className="mt-1.5 max-w-[62ch] text-[15px] leading-6 text-crux-text-secondary">{t.starts.lead}</p>
      <div role="group" aria-label={t.starts.needLabel} className="mt-3 flex flex-wrap gap-2">
        {NEEDS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={need === item}
            onClick={() => { before.current = places(); needChoice.set(need === item ? null : item); }}
            className={cn("min-h-11 touch-manipulation rounded-full border px-4 text-[14px] transition-colors duration-150 focus-visible:rounded-full motion-reduce:transition-none", need === item ? "border-crux-green-dark bg-crux-green-tint font-medium text-crux-green-deep" : "border-crux-border bg-white text-crux-text-primary hover:border-crux-green-mid hover:bg-crux-green-tint")}
          >
            {t.starts.needs[item]}
          </button>
        ))}
      </div>
      <ol ref={list} className="mt-4 space-y-3">
        {shown.map((point) => <li key={point.id} data-point={point.id}><PointCard point={point} checkName={checkName(point.check_id)} projectId={payload.project.project_id} onAsk={onAsk} /></li>)}
      </ol>
    </section>
  );
}
