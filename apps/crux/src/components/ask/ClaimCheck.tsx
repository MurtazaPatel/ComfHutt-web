"use client";

import { useContext, useEffect, useId, useRef, useState } from "react";
import { Check, CircleDashed, CircleHelp, GitCompareArrows, Minus } from "lucide-react";
import type { AgentClaim, ClaimResult } from "@/lib/ask/agent";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";
import { CopyButton } from "./CopyButton";
import { SavingContext } from "./useChats";

/** The words carry the result. The shape beside them only helps the eye. */
const RESULT_ICON: Record<ClaimResult, typeof Check> = {
  matches: Check,
  differs: GitCompareArrows,
  partly_checked: CircleDashed,
  not_on_record: Minus,
  cannot_check: CircleHelp,
};

/** A forwarded message is longer than a question, so this box holds more than the one below. */
const MAX_CLAIM_TEXT = 2000;

/** Paste what you were told. One box, one button. The line beside the button says what becomes of the text. */
export function ClaimBox({ projects, onCheck, titleTag: Title = "h2", arrived = false, className }: {
  /** One project: it is about that one. Several: the reader picks. */
  projects: { id: string; name: string }[];
  onCheck: (text: string, project: { id: string; name: string }) => void;
  titleTag?: "h1" | "h2";
  /** They came to the page for this box, so it is brought into view and takes the focus. */
  arrived?: boolean;
  className?: string;
}) {
  const t = useWords();
  const id = useId();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string | null>(projects.length === 1 ? projects[0]!.id : null);
  const project = projects.find((item) => item.id === picked);
  const saving = useContext(SavingContext);
  const privacy = saving === "yes" ? t.chats.pasted : saving === "no" ? t.claims.privacy : t.chats.pastedUnknown;
  const box = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!arrived) return;
    // The title, not the text box: a phone would open its keyboard over the choice of project.
    title.current?.focus({ preventScroll: true });
    // On a small screen it is taller than the view, and its title must not be cut off.
    box.current?.scrollIntoView({ block: box.current.offsetHeight > window.innerHeight * 0.85 ? "start" : "center" });
  }, [arrived]);
  const ready = text.trim().length > 0 && project !== undefined;
  return (
    <section ref={box} aria-labelledby={`${id}-title`} className={cn("scroll-mt-16 rounded-[var(--radius-panel)] border border-crux-border bg-crux-bg-primary p-5 sm:p-6", className)}>
      <Title ref={title} tabIndex={arrived ? -1 : undefined} id={`${id}-title`} className="outline-none text-xl font-semibold text-crux-text-primary">{t.claims.title}</Title>
      <p className="mt-1.5 max-w-[60ch] text-[15px] leading-6 text-crux-text-secondary">{t.claims.lead}</p>
      <form className="mt-4" onSubmit={(event) => { event.preventDefault(); if (ready) { onCheck(text.trim(), project); setText(""); } }}>
        {projects.length > 1 && (
          <fieldset className="mb-4">
            <legend className="text-[14px] font-medium text-crux-text-primary">{t.claims.whichProject}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {projects.map((item) => (
                <label key={item.id} className="relative inline-flex min-h-11 cursor-pointer items-center rounded-full border border-crux-border bg-white px-4 text-[14px] text-crux-text-primary has-checked:border-crux-green-dark has-checked:bg-crux-green-tint has-checked:font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-crux-green-dark">
                  <input type="radio" name={`${id}-project`} checked={picked === item.id} onChange={() => setPicked(item.id)} className="sr-only" />{item.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <label htmlFor={`${id}-text`} className="text-[14px] font-medium text-crux-text-primary">{t.claims.textLabel}</label>
        <textarea
          id={`${id}-text`}
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={4}
          maxLength={MAX_CLAIM_TEXT}
          autoComplete="off"
          placeholder={t.claims.example}
          aria-describedby={`${id}-note`}
          className="mt-2 block w-full resize-y rounded-[var(--radius-control)] border border-crux-border bg-white px-4 py-3 text-[16px] leading-6 text-crux-text-primary outline-none placeholder:text-crux-text-muted focus:border-crux-green-mid focus:ring-4 focus:ring-crux-green/15"
        />
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
          <button type="submit" disabled={!ready} className="btn-crux">{t.claims.submit}</button>
          <p id={`${id}-note`} className="min-w-0 flex-1 basis-56 text-[13px] leading-5 text-crux-text-secondary">{privacy}{text.length >= MAX_CLAIM_TEXT && ` ${t.claims.full({ count: MAX_CLAIM_TEXT })}`}</p>
        </div>
      </form>
    </section>
  );
}

const questionsText = (claims: AgentClaim[]) => [...new Set(claims.flatMap((claim) => claim.askBuilder ?? []))];

/** Each claim beside the filing. Never a verdict on the person who said it: the filing can be old or wrong too. */
export function ClaimsView({ claims, finished }: { claims: AgentClaim[]; finished: boolean }) {
  const t = useWords();
  const questions = questionsText(claims);
  return (
    <div>
      <ul className="divide-y divide-crux-line overflow-hidden rounded-[var(--radius-card)] border border-crux-border bg-white">
        {claims.map((claim) => {
          const Icon = RESULT_ICON[claim.result];
          return (
            <li key={claim.id} className="ask-in p-4 sm:p-5">
              <p className="flex items-center gap-2 text-[14px] font-semibold leading-5 text-crux-text-primary">
                <span aria-hidden className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full", claim.result === "matches" ? "bg-crux-green-tint text-crux-green-dark" : "border border-crux-text-secondary text-crux-text-primary")}><Icon size={13} strokeWidth={2.5} /></span>
                {t.claims.results[claim.result]}
              </p>
              <dl className="mt-3 grid gap-3 text-[15px] leading-6 sm:grid-cols-2 sm:gap-6">
                <div className="min-w-0">
                  <dt className="text-[13px] leading-5 text-crux-text-secondary">{t.claims.told}</dt>
                  <dd className="mt-0.5 break-words text-crux-text-primary">{claim.said}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[13px] leading-5 text-crux-text-secondary">{t.claims.filed}</dt>
                  <dd className="mt-0.5 break-words text-crux-text-primary">
                    {claim.filed ?? (claim.result === "cannot_check" ? t.claims.opinion : t.claims.noRecord)}
                    {claim.source && <span className="mt-0.5 block text-[13px] leading-5 text-crux-text-secondary">{claim.source}{claim.asOf ? `, ${/^\d/.test(claim.asOf) ? t.claims.asOf({ date: claim.asOf }) : claim.asOf}` : ""}</span>}
                  </dd>
                </div>
              </dl>
              {claim.note && <p className="mt-3 max-w-[66ch] text-[14px] leading-6 text-crux-text-secondary">{claim.note}</p>}
            </li>
          );
        })}
      </ul>
      {finished && questions.length > 0 && (
        <section aria-label={t.claims.visitLabel} className="ask-in mt-6">
          <h3 className="text-[17px] font-semibold text-crux-text-primary">{t.claims.visitTitle}</h3>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-[16px] leading-7 marker:text-crux-text-secondary">{questions.map((question) => <li key={question} className="pl-1">{question}</li>)}</ol>
          <CopyButton text={questions.map((question, index) => `${index + 1}. ${question}`).join("\n")} label={t.claims.copyQuestions} className="mt-3" outline />
        </section>
      )}
      {finished && <p className="mt-5 max-w-[66ch] text-[13px] leading-5 text-crux-text-secondary">{t.claims.caution}</p>}
    </div>
  );
}
