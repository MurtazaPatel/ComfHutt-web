"use client";

import { useId, useState } from "react";
import { ArrowRight, ExternalLink, Pencil, RotateCw } from "lucide-react";
import { packOffer } from "@/config/ask";
import type { AgentStatement, FailureKind } from "@/lib/ask/agent";
import { closestQuestion, buildAnswer, explainCheck, NO_ADVICE, QUESTIONS, questionsFor, sourceText, type AnswerSource, type QuestionId } from "@/lib/ask/answers";
import { readIntent } from "@/lib/ask/intent";
import { isTrial, TRIAL_NOTE } from "@/lib/ask/trial";
import type { GradePayload } from "@/lib/fg1/types";
import { cn } from "@/lib/utils";
import { AnswerView } from "./AnswerView";
import { ClaimsView } from "./ClaimCheck";
import { CopyButton, QUIET_ACTION } from "./CopyButton";
import { LimitPanel } from "./LimitPanel";
import type { AgentReply, Turn } from "./useAskThread";
import { StepsTaken, StillWorking, WorkingLine } from "./WorkingLine";

export interface AgentActions {
  onRetry: (turn: Turn) => void;
  /** Put the last question back in the box to change it. */
  onEdit: (turn: Turn) => void;
  onSay: (text: string) => void;
  onQuestion: (question: QuestionId) => void;
  onSearch: (query: string) => void;
  onSeeGrade: (projectId: string) => void;
}

/** Words appear at a quick reading pace. */
const WORD_MS = 16;
/** Text that is already here is on the page at once. Its words finish appearing within this, however many came together. */
const LONGEST_MS = 700;
const BACKLOG_MS = 450;
const wordsIn = (text: string) => text.split(/(?<=\s)/);
const wordsMs = (text: string) => Math.min(wordsIn(text).length * WORD_MS, LONGEST_MS);

function Words({ text, moving, from }: { text: string; moving: boolean; from: number }) {
  if (!moving) return text;
  const parts = wordsIn(text);
  const step = Math.min(WORD_MS, LONGEST_MS / parts.length);
  return parts.map((part, index) => <span key={index} className="ask-word" style={{ animationDelay: `${Math.round(from + index * step)}ms` }}>{part}</span>);
}

function uniqueSources(statements: AgentStatement[]): AnswerSource[] {
  const seen = new Map<string, AnswerSource>();
  for (const { sources } of statements) for (const source of sources) if (!seen.has(sourceText(source))) seen.set(sourceText(source), source);
  return [...seen.values()];
}

/** One statement, with small numbered marks that open its sources in place. */
function Statement({ statement, all, moving }: { statement: AgentStatement; all: AnswerSource[]; moving: ((text: string) => number) | null }) {
  // Set once, when the line arrives: it starts as the line before it finishes, never long after.
  const [from] = useState(() => moving?.(statement.text) ?? 0);
  const [open, setOpen] = useState(false);
  const id = useId();
  const { text, sources } = statement;
  // General words already have their own line above them that says so.
  const label = statement.kind === "general" ? null : statement.label;
  const numbers = sources.map((source) => all.findIndex((item) => sourceText(item) === sourceText(source)) + 1);
  return (
    <div>
      <p className="break-words">
        {label && <strong className={cn("font-semibold", moving && "ask-word")} style={moving ? { animationDelay: `${from}ms` } : undefined}>{label}: </strong>}
        <Words text={text} moving={moving !== null} from={from} />
        {sources.length > 0 && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            aria-label={`${sources.length === 1 ? "Source" : "Sources"}: ${sources.map(sourceText).join("; ")}`}
            onClick={() => setOpen((now) => !now)}
            style={moving ? { animationDelay: `${from + wordsMs(text)}ms` } : undefined}
            className={cn(moving && "ask-word", "relative ml-1.5 inline-flex h-5 min-w-5 touch-manipulation select-none items-center justify-center rounded-md px-1.5 align-[2px] text-[11px] font-semibold tabular-nums before:absolute before:-inset-3 before:content-['']", open ? "bg-crux-green-dark text-white" : "bg-crux-green-tint text-crux-green-deep hover:bg-crux-green-dark hover:text-white")}
          >
            {numbers.join(", ")}
          </button>
        )}
        {statement.kind === "record" && sources.length === 0 && <span className="ml-1.5 text-[13px] text-crux-text-secondary">(source not given)</span>}
      </p>
      {open && (
        <ul id={id} className="ask-in mt-2 space-y-1 border-l-2 border-crux-green pl-4 text-[14px] leading-6 text-crux-text-secondary">
          {sources.map((source) => (
            <li key={sourceText(source)}>
              {source.url
                ? <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-crux-green-dark underline underline-offset-4">{sourceText(source)}<ExternalLink aria-hidden size={14} className="shrink-0" /><span className="sr-only"> (opens in a new tab)</span></a>
                : sourceText(source)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const minutes = (seconds: number) => {
  const count = Math.ceil(seconds / 60);
  return count <= 1 ? "a minute" : count < 60 ? `${count} minutes` : `about ${Math.ceil(count / 60)} ${count <= 60 ? "hour" : "hours"}`;
};

export function failureText(kind: FailureKind, retryAfterS: number | null, kept: boolean): string {
  const wait = retryAfterS ? ` Try again in ${minutes(retryAfterS)}.` : " Try again shortly.";
  switch (kind) {
    case "off": return "Typed questions are not available right now.";
    case "limited": return `That was a lot of questions in a short time.${wait}`;
    case "daily": return "You have used today’s free questions.";
    case "busy": return `CRUX is answering as many people as it can right now.${wait}`;
    case "network": return typeof navigator !== "undefined" && navigator.onLine === false
      ? "You are offline. Your question is still here; try again when you are connected."
      : "CRUX could not be reached. Check your connection and try again.";
    case "dropped": return kept ? "The answer was cut off here. What had arrived is kept above." : "The connection was cut before an answer arrived.";
    case "slow": return kept ? "The rest took too long, so CRUX stopped waiting. What had arrived is kept above." : "This took too long, so CRUX stopped waiting.";
    case "refused": return "CRUX could not read that question. Try shorter or simpler words.";
  }
}

/** Never a dead end: what the stored record can still say, and what to press next. */
function Fallback({ reply, payload, actions }: { reply: AgentReply; payload: GradePayload | null; actions: AgentActions }) {
  const { ask } = reply;
  const sameProject = payload && (!ask.project || payload.project.project_id === ask.project.id) ? payload : null;
  const about = ask.quote?.about;
  const quoteMatches = !ask.quote?.projectId || ask.quote.projectId === sameProject?.project.project_id;
  const explained = sameProject && quoteMatches && about?.type === "check" ? explainCheck(about.check_id, sameProject) : null;
  const closest = !explained && sameProject && ask.mode === "ask" && !ask.quote ? closestQuestion(ask.message) : null;
  const offered = sameProject ? questionsFor(sameProject).filter((question) => question !== closest) : [];
  const stood = explained ?? (closest && sameProject && questionsFor(sameProject).includes(closest) ? buildAnswer(closest, sameProject) : null);
  const intent = ask.mode === "ask" && !ask.quote ? readIntent(ask.message) : null;
  return (
    <div className="mt-5">
      {intent?.kind === "question" && intent.advice && <p className="mb-4">{NO_ADVICE}</p>}
      {stood && (
        <div className="mb-5 border-l-2 border-crux-border pl-4">
          <p className="mb-2 text-[13px] font-medium leading-5 text-crux-text-secondary">Meanwhile, from the stored record</p>
          <AnswerView answer={stood} />
        </div>
      )}
      {offered.length > 0 && (
        <>
          <p className="text-[14px] leading-5 text-crux-text-secondary">These answers are ready now:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {offered.map((question) => <button key={question} type="button" onClick={() => actions.onQuestion(question)} className="min-h-11 rounded-full border border-crux-border bg-white px-4 text-left text-[14px] text-crux-text-primary hover:border-crux-green-mid hover:bg-crux-green-tint focus-visible:rounded-full">{QUESTIONS[question]}</button>)}
          </div>
        </>
      )}
      {!sameProject && intent?.kind === "search" && (
        <button type="button" onClick={() => actions.onSearch(intent.query)} className="btn-crux btn-crux--outline">Look up “{intent.query.slice(0, 60)}” as a project</button>
      )}
    </div>
  );
}

function plainText(reply: AgentReply, sources: AnswerSource[], nameOf: (id: string) => string | null): string {
  const lines = reply.statements.map(({ kind, label, text, projectId }) => `${projectId && nameOf(projectId) ? `[${nameOf(projectId)}] ` : ""}${label ? `${label}: ` : ""}${text}${kind === "general" ? " (general information)" : ""}`);
  const claims = reply.claims.map((claim) => `You were told: ${claim.said}\nThe filing says: ${claim.filed ?? "not in our records"}${claim.source ? ` (${claim.source}${claim.asOf ? `, ${claim.asOf}` : ""})` : ""}`);
  return [...claims, ...lines, ...(sources.length ? [`Sources: ${sources.map(sourceText).join("; ")}`] : []), "CRUX Preview, not a valuation."].join("\n\n");
}

export function AgentAnswer({ turn, reply, latest, payload, openProjectId, nameOf, actions }: {
  turn: Turn;
  reply: AgentReply;
  latest: boolean;
  /** The stored record of the project in focus, for the plain answers. */
  payload: GradePayload | null;
  openProjectId: string | null;
  nameOf: (id: string) => string | null;
  actions: AgentActions;
}) {
  const { statements, claims, phase } = reply;
  // An answer already finished when this mounts (coming back to the chat) is simply there.
  const [live] = useState(() => phase === "working");
  const working = phase === "working";
  const all = uniqueSources(statements);

  // Every line is on the page the moment it arrives. Only how its words fade in is spaced out.
  const [pace] = useState(() => {
    let free = 0;
    return (text: string) => {
      const now = performance.now();
      const start = Math.min(Math.max(free, now), now + BACKLOG_MS);
      free = start + wordsMs(text);
      return start - now;
    };
  });
  const settled = !working;
  const began = statements.length > 0 || claims.length > 0;
  const projects = new Set(statements.flatMap(({ projectId }) => projectId ?? []));
  const trial = statements.some(({ kind, projectId }) => kind === "record" && projectId !== null && isTrial(projectId));
  const elsewhere = [...projects].filter((id) => id !== openProjectId && nameOf(id));
  const { failure } = reply;
  const unavailable = phase === "done" && reply.outcome === "unavailable";
  const needsFallback = failure !== null || unavailable;

  return (
    <div className="max-w-[68ch] text-[16px] leading-7 text-crux-text-primary">
      {began ? <StepsTaken steps={reply.steps} sources={settled ? all : []} /> : working && <WorkingLine step={reply.steps.at(-1)} />}

      {claims.length > 0 && <ClaimsView claims={claims} finished={!working} />}

      <div aria-live={live && latest ? "polite" : "off"} aria-relevant="additions" className={cn("space-y-3.5", claims.length > 0 && statements.length > 0 && "mt-6")}>
        {statements.map((statement, index) => {
          const previous = statements[index - 1];
          const heading = projects.size > 1 && statement.projectId && statement.projectId !== previous?.projectId ? nameOf(statement.projectId) : null;
          const general = statement.kind === "general";
          return (
            <div key={index} className={cn(general && "border-l-2 border-dashed border-crux-text-muted pl-4", heading && index > 0 && "pt-3")}>
              {heading && <h3 className="mb-1 text-[17px] font-semibold">{heading}</h3>}
              {general && previous?.kind !== "general" && <p className="text-[13px] font-medium leading-6 text-crux-text-secondary">General information, not from CRUX records</p>}
              {/* The heading has just named the project, so the line need not begin with the name again. */}
              <Statement statement={heading && statement.text.startsWith(`${heading}: `) ? { ...statement, text: statement.text.slice(heading.length + 2) } : statement} all={all} moving={live && latest ? pace : null} />
            </div>
          );
        })}
      </div>

      {working && began && <StillWorking step={reply.stepIsNews ? reply.steps.at(-1) ?? null : null} arrived={statements.length + claims.length} />}

      {phase === "stopped" && <p className="mt-3 text-[14px] leading-6 text-crux-text-secondary">{began ? "Stopped here." : "Stopped before an answer arrived."}</p>}
      {phase === "done" && reply.notice && settled && <p className={cn("ask-in", began && "mt-4")}>{reply.notice}</p>}
      {phase === "done" && !reply.notice && !began && settled && <p className="ask-in">{unavailable ? "CRUX could not give a checked answer to this just now." : "CRUX has nothing on record that answers this."}</p>}

      {failure?.kind === "daily" ? (
        <LimitPanel questions={payload ? questionsFor(payload) : []} projectName={payload?.project.name ?? null} onQuestion={actions.onQuestion} pack={packOffer()} />
      ) : (
        <>
          {failure && <p className={cn("ask-in", began && "mt-4 text-[15px]")}>{failureText(failure.kind, failure.retryAfterS, began)}</p>}
          {needsFallback && <Fallback reply={reply} payload={payload} actions={actions} />}
        </>
      )}

      {settled && reply.unread && <p className="mt-3 text-[14px] leading-6 text-crux-text-secondary">Part of this answer could not be shown. Try again to get all of it.</p>}
      {settled && trial && <p className="mt-4 text-[13px] leading-5 text-crux-text-secondary">{TRIAL_NOTE} It can change.</p>}

      {settled && elsewhere.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {elsewhere.slice(0, 3).map((id) => <button key={id} type="button" onClick={() => actions.onSeeGrade(id)} className="btn-crux btn-crux--outline">Open {nameOf(id)}</button>)}
        </div>
      )}

      {settled && failure?.kind !== "daily" && (
        <div className="-ml-3 mt-3 flex flex-wrap items-center">
          {began && <CopyButton text={plainText(reply, all, nameOf)} label="Copy" />}
          {latest && failure?.kind !== "refused" && <button type="button" onClick={() => actions.onRetry(turn)} className={QUIET_ACTION}><RotateCw aria-hidden size={15} />Try again</button>}
          {latest && reply.ask.mode === "ask" && <button type="button" onClick={() => actions.onEdit(turn)} className={QUIET_ACTION}><Pencil aria-hidden size={15} />Edit question</button>}
        </div>
      )}

      {settled && latest && reply.left !== null && reply.left <= 3 && phase === "done" && (
        <p className="mt-2 text-[13px] leading-5 text-crux-text-secondary">{reply.left === 0 ? "That was your last free question today." : `${reply.left} free ${reply.left === 1 ? "question" : "questions"} left today.`} They return at midnight, India time.</p>
      )}

      {settled && latest && reply.followUps.length > 0 && (
        <ul aria-label="Ask next" className="ask-in mt-4 divide-y divide-crux-line border-y border-crux-line">
          {reply.followUps.map((item) => (
            <li key={item}><button type="button" onClick={() => actions.onSay(item)} className="flex min-h-12 w-full touch-manipulation items-center justify-between gap-4 py-2.5 text-left text-[15px] leading-6 text-crux-text-primary transition-colors duration-150 hover:text-crux-green-dark motion-reduce:transition-none">{item}<ArrowRight aria-hidden size={16} className="shrink-0 text-crux-green-dark" /></button></li>
          ))}
        </ul>
      )}
    </div>
  );
}
