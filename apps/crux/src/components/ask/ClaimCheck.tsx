"use client";

import { useId, useState } from "react";
import { Check, CircleDashed, CircleHelp, GitCompareArrows, Minus } from "lucide-react";
import type { AgentClaim, ClaimResult } from "@/lib/ask/agent";
import { cn } from "@/lib/utils";
import { CopyButton } from "./CopyButton";

/** The words carry the result. The shape beside them only helps the eye. */
const RESULT: Record<ClaimResult, { words: string; Icon: typeof Check }> = {
  matches: { words: "Same as the filing", Icon: Check },
  differs: { words: "Different from the filing", Icon: GitCompareArrows },
  partly_checked: { words: "Only partly checked", Icon: CircleDashed },
  not_on_record: { words: "Not in our records", Icon: Minus },
  cannot_check: { words: "Cannot be checked", Icon: CircleHelp },
};

/** A forwarded message is longer than a question, so this box holds more than the one below. */
const MAX_CLAIM_TEXT = 2000;
const EXAMPLE = "e.g. “Possession by December 2026, all permissions in place, 80% booked.”";

/** Paste what you were told. One box, one button; the text goes to be checked and is kept nowhere. */
export function ClaimBox({ projects, onCheck, titleTag: Title = "h2", className }: {
  /** One project: it is about that one. Several: the reader picks. */
  projects: { id: string; name: string }[];
  onCheck: (text: string, project: { id: string; name: string }) => void;
  titleTag?: "h1" | "h2";
  className?: string;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string | null>(projects.length === 1 ? projects[0]!.id : null);
  const project = projects.find((item) => item.id === picked);
  const ready = text.trim().length > 0 && project !== undefined;
  return (
    <section aria-labelledby={`${id}-title`} className={cn("rounded-[var(--radius-panel)] border border-crux-border bg-crux-bg-primary p-5 sm:p-6", className)}>
      <Title id={`${id}-title`} className="text-xl font-semibold text-crux-text-primary">Check what they told you</Title>
      <p className="mt-1.5 max-w-[60ch] text-[15px] leading-6 text-crux-text-secondary">Paste a message from the builder or broker. CRUX puts each claim beside what the official filing says.</p>
      <form className="mt-4" onSubmit={(event) => { event.preventDefault(); if (ready) { onCheck(text.trim(), project); setText(""); } }}>
        {projects.length > 1 && (
          <fieldset className="mb-4">
            <legend className="text-[14px] font-medium text-crux-text-primary">Which project is it about?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {projects.map((item) => (
                <label key={item.id} className="relative inline-flex min-h-11 cursor-pointer items-center rounded-full border border-crux-border bg-white px-4 text-[14px] text-crux-text-primary has-checked:border-crux-green-dark has-checked:bg-crux-green-tint has-checked:font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-crux-green-dark">
                  <input type="radio" name={`${id}-project`} checked={picked === item.id} onChange={() => setPicked(item.id)} className="sr-only" />{item.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <label htmlFor={`${id}-text`} className="text-[14px] font-medium text-crux-text-primary">What you were told</label>
        <textarea
          id={`${id}-text`}
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={4}
          maxLength={MAX_CLAIM_TEXT}
          autoComplete="off"
          placeholder={EXAMPLE}
          aria-describedby={`${id}-note`}
          className="mt-2 block w-full resize-y rounded-[var(--radius-control)] border border-crux-border bg-white px-4 py-3 text-[16px] leading-6 text-crux-text-primary outline-none placeholder:text-crux-text-muted focus:border-crux-green-mid focus:ring-4 focus:ring-crux-green/15"
        />
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
          <button type="submit" disabled={!ready} className="btn-crux">Check against the filing</button>
          <p id={`${id}-note`} className="min-w-0 flex-1 basis-56 text-[13px] leading-5 text-crux-text-secondary">CRUX does not store this text. Leave out names and phone numbers.{text.length >= MAX_CLAIM_TEXT ? ` This box holds ${MAX_CLAIM_TEXT} characters; check the rest separately.` : ""}</p>
        </div>
      </form>
    </section>
  );
}

const questionsText = (claims: AgentClaim[]) => [...new Set(claims.flatMap((claim) => claim.askBuilder ?? []))];

/** Each claim beside the filing. Never a verdict on the person who said it: the filing can be old or wrong too. */
export function ClaimsView({ claims, finished }: { claims: AgentClaim[]; finished: boolean }) {
  const questions = questionsText(claims);
  return (
    <div>
      <ul className="divide-y divide-crux-line overflow-hidden rounded-[var(--radius-card)] border border-crux-border bg-white">
        {claims.map((claim) => {
          const { words, Icon } = RESULT[claim.result];
          return (
            <li key={claim.id} className="ask-in p-4 sm:p-5">
              <p className="flex items-center gap-2 text-[14px] font-semibold leading-5 text-crux-text-primary">
                <span aria-hidden className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full", claim.result === "matches" ? "bg-crux-green-tint text-crux-green-dark" : "border border-crux-text-secondary text-crux-text-primary")}><Icon size={13} strokeWidth={2.5} /></span>
                {words}
              </p>
              <dl className="mt-3 grid gap-3 text-[15px] leading-6 sm:grid-cols-2 sm:gap-6">
                <div className="min-w-0">
                  <dt className="text-[13px] leading-5 text-crux-text-secondary">You were told</dt>
                  <dd className="mt-0.5 break-words text-crux-text-primary">{claim.said}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[13px] leading-5 text-crux-text-secondary">The filing says</dt>
                  <dd className="mt-0.5 break-words text-crux-text-primary">
                    {claim.filed ?? (claim.result === "cannot_check" ? "This is an opinion or a promise, not something a filing holds." : "We hold no record of this.")}
                    {claim.source && <span className="mt-0.5 block text-[13px] leading-5 text-crux-text-secondary">{claim.source}{claim.asOf ? `, ${/^\d/.test(claim.asOf) ? `as of ${claim.asOf}` : claim.asOf}` : ""}</span>}
                  </dd>
                </div>
              </dl>
              {claim.note && <p className="mt-3 max-w-[66ch] text-[14px] leading-6 text-crux-text-secondary">{claim.note}</p>}
            </li>
          );
        })}
      </ul>
      {finished && questions.length > 0 && (
        <section aria-label="Questions for the site visit" className="ask-in mt-6">
          <h3 className="text-[17px] font-semibold text-crux-text-primary">Take these to the site visit</h3>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-[16px] leading-7 marker:text-crux-text-secondary">{questions.map((question) => <li key={question} className="pl-1">{question}</li>)}</ol>
          <CopyButton text={questions.map((question, index) => `${index + 1}. ${question}`).join("\n")} label="Copy these questions" className="mt-3" outline />
        </section>
      )}
      {finished && <p className="mt-5 max-w-[66ch] text-[13px] leading-5 text-crux-text-secondary">A filing can be out of date or wrong as well, so its date is shown. A difference is a reason to ask, nothing more.</p>}
    </div>
  );
}
