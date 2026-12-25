"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { ABOUT_KEYS, MOST, QUESTIONS, type About, type AboutKey, type AboutStore, type Answers } from "@/lib/ask/about-me";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";
import { useDialog } from "./useDialog";

const QUIET = "inline-flex min-h-11 touch-manipulation items-center gap-1.5 rounded-full px-3 text-[14px] font-medium text-crux-text-secondary hover:bg-crux-bg-secondary hover:text-crux-text-primary focus-visible:rounded-full disabled:opacity-60";

/**
 * One question on a screen. A tap answers it and moves on, back is always possible, and leaving is as easy as
 * answering. With `only` it is one question, opened from Settings to change its answer.
 */
export function AboutQuestions({ store, about, only, onClose }: {
  store: AboutStore;
  about: About;
  only?: AboutKey;
  /** `saved` when answers were kept. Closed with nothing said or skipped, neither is. */
  onClose: (how: "saved" | "skipped" | "closed") => void;
}) {
  const t = useWords();
  const title = useId();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const [share, setShare] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const heading = useRef<HTMLHeadingElement>(null);
  const keys = only ? [only] : ABOUT_KEYS;
  const key = keys[step]!;
  const last = step === keys.length - 1;
  const given = Object.values(answers).some((chosen) => chosen.length > 0);

  async function keep(now: Partial<Answers>, sharing: boolean) {
    if (state === "busy") return;
    setState("busy");
    const ok = await store.save({ answers: now, ...(only ? {} : { seen: true, ...(sharing ? { shareOk: true } : {}) }) });
    if (ok) onClose("saved");
    else setState("failed");
  }
  function skipAll() {
    if (given) return void keep(answers, false);
    void store.save({ seen: true });
    onClose("skipped");
  }
  const dialog = useDialog(true, () => { if (only || !given) onClose("closed"); else void keep(answers, false); });
  useEffect(() => { heading.current?.focus(); }, [step]);

  const chosen = answers[key] ?? about.answers[key];
  const many = MOST[key] > 1;
  const next = () => { setState("idle"); setStep(step + 1); };
  function choose(choice: string) {
    const now = { ...answers, [key]: !many ? [choice] : chosen.includes(choice) ? chosen.filter((item) => item !== choice) : [...chosen, choice].slice(-MOST[key]) };
    setAnswers(now);
    if (many) return;
    if (only) void keep(now, false);
    else if (!last) next();
  }

  const words = t.about.questions[key];
  const choices: Record<string, string> = words.choices;
  return (
    <dialog {...dialog} aria-labelledby={title} className="ask-prompt ask-questions">
      <div className="flex min-h-full flex-col p-5 sm:min-h-[600px] sm:p-7">
        <div className="sticky top-0 z-10 -mx-5 flex min-h-11 items-center justify-between gap-4 bg-white px-5 sm:-mx-7 sm:px-7">
          <p className="text-[14px] leading-5 text-crux-text-secondary">{only ? t.about.title : t.about.place({ at: step + 1, of: keys.length })}</p>
          <button type="button" disabled={state === "busy"} onClick={only ? () => onClose("closed") : skipAll} className={cn(QUIET, "-mr-3")}>{only ? t.about.close : given ? t.about.skipRest : t.about.skipAll}</button>
        </div>
        {!only && <div aria-hidden className="mt-2 flex gap-1.5">{keys.map((item, index) => <span key={item} className={cn("h-1 flex-1 rounded-full transition-colors duration-200 motion-reduce:transition-none", index <= step ? "bg-crux-green-dark" : "bg-crux-line")} />)}</div>}

        <div key={key} className="ask-in mt-7 flex-1">
          <h2 ref={heading} id={title} tabIndex={-1} className="t-h3 break-words text-crux-text-primary outline-none">{words.ask}</h2>
          {step === 0 && !only && <p className="mt-2 text-[15px] leading-6 text-crux-text-secondary">{t.about.lead}</p>}
          {many && <p className="mt-2 text-[15px] leading-6 text-crux-text-secondary">{t.about.upTo({ count: MOST[key] })}</p>}
          <div role="group" aria-labelledby={title} className={cn(last && !only ? "mt-4" : "mt-5", key === "budget" ? "grid grid-cols-2 gap-2" : last && !only ? "space-y-1.5" : "space-y-2.5")}>
            {QUESTIONS[key].map((choice) => {
              const on = chosen.includes(choice);
              return (
                <button key={choice} type="button" aria-pressed={on} disabled={state === "busy"} onClick={() => choose(choice)} className={cn("flex w-full touch-manipulation items-center justify-between gap-3 rounded-[var(--radius-control)] border px-4 text-left text-[16px] leading-6 transition-colors duration-150 motion-reduce:transition-none", last && !only ? "min-h-11 py-2" : "min-h-[52px] py-3", on ? "border-crux-green-dark bg-crux-green-tint font-medium text-crux-green-deep" : "border-crux-border bg-white text-crux-text-primary hover:border-crux-green-mid hover:bg-crux-green-tint")}>
                  {choices[choice]}{on && <Check aria-hidden size={18} className="shrink-0 text-crux-green-dark" />}
                </button>
              );
            })}
          </div>
          {last && !only && (
            <div className="mt-5 border-t border-crux-line pt-4">
              <p className="text-[14px] leading-6 text-crux-text-secondary">{t.about.use}</p>
              <label className="mt-2 flex min-h-11 cursor-pointer touch-manipulation items-start gap-3 py-2 text-[15px] leading-6 text-crux-text-primary">
                <input type="checkbox" checked={share} onChange={(event) => setShare(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-crux-green-dark" />
                <span>{t.about.share} <span className="block text-[14px] text-crux-text-secondary">{t.about.shareHow}</span></span>
              </label>
            </div>
          )}
          {state === "failed" && <p role="alert" className="mt-4 text-[15px] leading-6 text-crux-text-primary">{t.about.failed}</p>}
        </div>

        <div className="mt-6 flex min-h-12 items-center justify-between gap-3">
          {step > 0 ? <button type="button" disabled={state === "busy"} onClick={() => { setState("idle"); setStep(step - 1); }} className={cn(QUIET, "-ml-3")}><ArrowLeft aria-hidden size={16} />{t.about.back}</button> : <span />}
          {last && (!only || many) ? <button type="button" disabled={state === "busy"} onClick={() => void keep(answers, share)} className="btn-crux min-h-12 px-8">{t.about.done}</button>
            : !only && chosen.length > 0 ? <button type="button" onClick={next} className="btn-crux min-h-12 px-8">{t.about.next}</button>
              : !only && <button type="button" onClick={next} className={cn(QUIET, "-mr-3")}>{t.about.skip}</button>}
        </div>
      </div>
    </dialog>
  );
}
