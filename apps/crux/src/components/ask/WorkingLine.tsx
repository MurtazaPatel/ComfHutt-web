"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { ComfHuttMark } from "@/components/brand/ComfHuttMark";
import type { AnswerSource } from "@/lib/ask/answers";
import { sourceText } from "@/lib/ask/answers";
import type { Effort } from "@/lib/ask/effort";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";

/** After this long on one step, the line says that this is no fault. A deeper answer may take longer before it does. */
const QUIET_MS: Record<Effort, number> = { instant: 8000, medium: 14_000, high: 5_000 };
/** High is told to take about two minutes (measured on 26 Dec 2026: 85 to 138 s). Past that, the line says so. */
const LONG_MS = 120_000;
const ROW = "flex min-h-11 items-center gap-2.5 text-[15px] leading-6";
const Mark = ({ working }: { working: boolean }) => (
  <span aria-hidden className={cn("flex h-5 w-5 shrink-0 items-center justify-center text-crux-green-dark", working && "ask-mark")}><ComfHuttMark className="h-4 w-4" /></span>
);

/**
 * What CRUX is doing right now, in the service's own words. Each step takes the place of the one before in the
 * same row, so nothing below it moves. A screen reader hears it from the page's one status region instead.
 */
export function WorkingLine({ step, effort = "instant" }: { step: string | undefined; effort?: Effort }) {
  const [quietFor, setQuietFor] = useState<string | null>(null);
  const t = useWords();
  const text = step ?? t.answer.asking;
  useEffect(() => {
    const timer = setTimeout(() => setQuietFor(text), QUIET_MS[effort]);
    return () => clearTimeout(timer);
  }, [text, effort]);
  const [longFor, setLongFor] = useState<string | null>(null);
  useEffect(() => {
    if (effort !== "high") return;
    const timer = setTimeout(() => setLongFor(text), LONG_MS);
    return () => clearTimeout(timer);
  }, [text, effort]);
  const late = quietFor === text;
  const long = longFor === text;
  const say = !late ? text : effort !== "high" ? t.answer.takingLonger({ step: text }) : long ? t.answer.longerStill({ step: text }) : t.answer.fullAnswer({ step: text });
  return (
    <div aria-hidden className={ROW} data-testid="working-line">
      <Mark working />
      <span key={say} className="ask-in min-w-0 break-words"><span className="ask-sweep">{say}</span></span>
    </div>
  );
}

/** Before the service has said anything. No shine: nothing is known to be at work yet, and most replies are quicker than this shows. */
export function Waiting({ text, late = false }: { text: string; late?: boolean }) {
  return <div aria-hidden className={cn(ROW, "text-crux-text-secondary", late && "ask-late")} data-testid="waiting"><Mark working={false} />{text}</div>;
}

/** Long enough that two lines arriving together never make it flash. */
const PAUSE_MS = 700;

/**
 * Under an answer that is still being written. A new step shows at once; a pause with no step says that more is
 * coming. The row keeps its height throughout, so the words above it never move and never look finished.
 */
export function StillWorking({ step, arrived, thinking, effort }: { step: string | null; arrived: number; thinking: boolean; effort: Effort }) {
  const t = useWords();
  const [pausedAt, setPausedAt] = useState(-1);
  useEffect(() => {
    const timer = setTimeout(() => setPausedAt(arrived), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [arrived]);
  return <div className="mt-2 min-h-11">{(step !== null || pausedAt === arrived) && (thinking ? <WorkingLine step={step ?? t.answer.stillWriting} effort={effort} /> : <Waiting text={t.answer.stillWriting} />)}</div>;
}

/** The same row once the answer has begun: closed, quiet, and there for anyone who wants to see the work. */
export function StepsTaken({ steps, sources }: { steps: string[]; sources: AnswerSource[] }) {
  const t = useWords();
  const [open, setOpen] = useState(false);
  if (steps.length === 0) return null;
  // CRUX’s own grade and comparisons are not records, so they are listed below but not counted.
  const count = sources.filter((source) => !source.name.startsWith("CRUX")).length;
  return (
    <div className="mb-1">
      <button type="button" aria-expanded={open} onClick={() => setOpen((now) => !now)} className={cn(ROW, "-ml-1 rounded-[var(--radius-control)] px-1 pr-2 text-left text-[14px] text-crux-text-secondary hover:text-crux-text-primary")}>
        <Mark working={false} />
        {count > 0 ? t.answer.lookedAt({ count }) : t.answer.whatItDid}
        <ChevronDown aria-hidden size={16} className={cn("transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} />
      </button>
      {open && (
        <div className="ask-in mb-3 ml-2.5 border-l border-crux-border pl-5 text-[14px] leading-6 text-crux-text-secondary">
          <ol className="space-y-1">{steps.map((step, index) => <li key={`${index}-${step}`}>{step}</li>)}</ol>
          {sources.length > 0 && (
            <>
              <p className="mt-3 font-medium text-crux-text-primary">{t.answer.recordsUsed}</p>
              <ul className="space-y-1">{sources.map((source) => <li key={sourceText(source)}>{sourceText(source)}</li>)}</ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
