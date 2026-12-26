"use client";

import { Fragment, useState, useSyncExternalStore } from "react";
import { ArrowRight, Pencil, RotateCw } from "lucide-react";
import { formatDate } from "@/components/fg1/format";
import { packOffer } from "@/config/ask";
import type { FailureKind, FollowUp } from "@/lib/ask/agent";
import { allowance, resetClock } from "@/lib/ask/allowance";
import type { Effort } from "@/lib/ask/effort";
import { closestQuestion, buildAnswer, explainCheck, questionsFor, type QuestionId } from "@/lib/ask/answers";
import { readIntent } from "@/lib/ask/intent";
import { isTrial } from "@/lib/ask/trial";
import { GUJARATI_OFFER, isGujarati, tagOf } from "@/lib/ask/language";
import { useWords } from "@/lib/ask/words";
import { answerWordsFor } from "@/lib/ask/words/answer-words";
import type { Wait, Words as Language } from "@/lib/ask/words/en";
import type { GradePayload } from "@/lib/fg1/types";
import { cn } from "@/lib/utils";
import { answerText } from "@/lib/ask/answer-text";
import { ACTS, AnswerLines, newPace, uniqueSources } from "./AnswerLines";
import { AnswerView } from "./AnswerView";
import { ClaimsView } from "./ClaimCheck";
import { CopyButton, QUIET_ACTION } from "./CopyButton";
import { useEffort } from "./EffortMenu";
import { LimitPanel } from "./LimitPanel";
import { RecordFacts } from "./RecordFacts";
import type { AgentReply, Turn } from "./useAskThread";
import { Waiting, StepsTaken, StillWorking, WorkingLine } from "./WorkingLine";

export interface AgentActions {
  onRetry: (turn: Turn) => void;
  /** Put the last question back in the box to change it. */
  onEdit: (turn: Turn) => void;
  onSay: (text: string) => void;
  onQuestion: (question: QuestionId) => void;
  onSearch: (query: string) => void;
  onSeeGrade: (projectId: string) => void;
  /** Set while the screen is in English. */
  onGujarati: (() => void) | null;
}

function waitFor(seconds: number | null): Wait {
  if (!seconds) return null;
  const count = Math.max(1, Math.ceil(seconds / 60));
  return count < 60 ? { unit: "minute", count } : { unit: "hour", count: Math.ceil(count / 60) };
}

export function failureText({ failure: say }: Language, kind: FailureKind, retryAfterS: number | null, kept: boolean): string {
  switch (kind) {
    case "off": return say.off;
    case "limited": return say.limited(waitFor(retryAfterS));
    case "daily": return say.daily;
    case "busy": return say.busy(waitFor(retryAfterS));
    case "network": return typeof navigator !== "undefined" && navigator.onLine === false ? say.offline : say.network;
    case "dropped": return kept ? say.droppedPart : say.dropped;
    case "slow": return kept ? say.slowPart : say.slow;
    case "refused": return say.refused;
  }
}

/** Never a dead end: what the stored record can still say, and what to press next. */
function Fallback({ reply, payload, actions }: { reply: AgentReply; payload: GradePayload | null; actions: AgentActions }) {
  const t = useWords();
  const { ask } = reply;
  const sameProject = payload && (!ask.project || payload.project.project_id === ask.project.id) ? payload : null;
  const about = ask.quote?.about;
  const quoteMatches = !ask.quote?.projectId || ask.quote.projectId === sameProject?.project.project_id;
  const explained = sameProject && quoteMatches && about?.type === "check" ? explainCheck(about.check_id, sameProject, t) : null;
  const closest = !explained && sameProject && ask.mode === "ask" && !ask.quote ? closestQuestion(ask.message) : null;
  const offered = sameProject ? questionsFor(sameProject).filter((question) => question !== closest) : [];
  const stood = explained ?? (closest && sameProject && questionsFor(sameProject).includes(closest) ? buildAnswer(closest, sameProject, t) : null);
  const intent = ask.mode === "ask" && !ask.quote ? readIntent(ask.message, t) : null;
  return (
    <div className="mt-5">
      {intent?.kind === "question" && intent.advice && <p className="mb-4">{t.common.noAdvice}</p>}
      {stood && (
        <div className="mb-5 border-l-2 border-crux-border pl-4">
          <p className="mb-2 text-[13px] font-medium leading-5 text-crux-text-secondary">{t.answer.meanwhile}</p>
          <AnswerView answer={stood} />
        </div>
      )}
      {offered.length > 0 && (
        <>
          <p className="text-[14px] leading-5 text-crux-text-secondary">{t.answer.readyNow}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {offered.map((question) => <button key={question} type="button" onClick={() => actions.onQuestion(question)} className="min-h-11 rounded-full border border-crux-border bg-white px-4 text-left text-[14px] text-crux-text-primary hover:border-crux-green-mid hover:bg-crux-green-tint focus-visible:rounded-full">{t.questions[question]}</button>)}
          </div>
        </>
      )}
      {!sameProject && intent?.kind === "search" && (
        <button type="button" onClick={() => actions.onSearch(intent.query)} className="btn-crux btn-crux--outline">{t.answer.lookUp({ query: intent.query.slice(0, 60) })}</button>
      )}
    </div>
  );
}

/** Under a question that needs the AI. One the record answers says nothing. `asked`: the level the count came with. */
function Uses({ followUp, asked }: { followUp: FollowUp; asked: Effort }) {
  const t = useWords();
  const now = useSyncExternalStore(allowance.subscribe, allowance.get, allowance.server);
  const effort = useEffort();
  const count = followUp.uses === 0 ? 0 : effort === asked ? followUp.uses : now?.uses[effort] ?? followUp.uses;
  return count > 0 ? <span className="block text-[13px] leading-5 text-crux-text-secondary">{t.answer.uses({ count })}</span> : null;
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
  const t = useWords();
  const { statements, facts, factsAt, claims, phase } = reply;
  const everything = [...facts, ...statements];
  // An answer already finished when this mounts (coming back to the chat) is simply there.
  const [live] = useState(() => phase === "working");
  const working = phase === "working";
  const all = uniqueSources(everything);
  // The answer may be in another language than the screen. It is marked, so it is read out and drawn rightly.
  const said = answerWordsFor(everything, t);
  const lang = said.lang === tagOf(t) ? undefined : said.lang;

  const [pace] = useState(newPace);
  /** The AI has said that it is at work. What only repeats the record is simply there. */
  const thinking = reply.steps.length > 0;
  const settled = !working;
  const began = statements.length > 0 || claims.length > 0;
  const projects = new Set(everything.flatMap(({ projectId }) => projectId ?? []));
  const trial = everything.some(({ kind, projectId }) => kind === "record" && projectId !== null && isTrial(projectId));
  const elsewhere = [...projects].filter((id) => id !== openProjectId && nameOf(id));
  const { failure } = reply;
  const limited = phase === "done" ? reply.limited : failure?.kind === "daily" ? "visitor" as const : null;
  // With none left, only what the record answers is offered.
  const followUps = limited || reply.allowance?.left === 0 ? reply.followUps.filter(({ uses }) => uses === 0) : reply.followUps;
  const unavailable = phase === "done" && reply.outcome === "unavailable";
  const needsFallback = failure !== null || unavailable;

  return (
    <div className="max-w-[68ch] text-[16px] leading-7 text-crux-text-primary">
      {began || (settled && facts.length > 0) ? <StepsTaken steps={reply.steps} sources={settled ? all : []} /> : working && (reply.steps.length > 0 ? <div className="min-h-12"><WorkingLine step={reply.steps.at(-1)} effort={reply.ask.effort} /></div> : <Waiting text={t.answer.asking} late />)}

      {claims.length > 0 && <ClaimsView claims={claims} finished={!working} />}

      <div lang={lang} aria-live={live && latest ? "polite" : "off"} aria-relevant="additions" className={cn("space-y-3.5", claims.length > 0 && statements.length > 0 && "mt-6")}>
        {/* In the order they came, so nothing on the page moves: the record’s own answer, the facts, then what the AI writes. */}
        {[statements.slice(0, factsAt), statements.slice(factsAt)].map((part, index) => (
          <Fragment key={index}>
            {index === 1 && facts.length > 0 && <RecordFacts facts={facts} all={all} title={working && statements.length === factsAt ? said.factsWaiting : said.facts} />}
            <AnswerLines statements={part} all={all} focus={reply.ask.project?.id ?? null} nameOf={nameOf} pace={live && latest && thinking ? pace : null} />
          </Fragment>
        ))}
      </div>

      {working && began && <StillWorking effort={reply.ask.effort} thinking={thinking} step={reply.stepIsNews ? reply.steps.at(-1) ?? null : null} arrived={statements.length + claims.length} />}

      {phase === "stopped" && <p className="mt-3 text-[14px] leading-6 text-crux-text-secondary">{began ? t.answer.stopped : t.answer.stoppedEarly}</p>}
      {phase === "done" && reply.notice && !reply.limited && settled && <p className={cn("ask-in", began && "mt-4")}>{reply.notice}</p>}
      {phase === "done" && !reply.notice && !began && settled && <p className="ask-in">{unavailable ? t.answer.unavailable : t.answer.nothing}</p>}

      {limited ? (
        <div className={cn(began && "mt-5")}><LimitPanel limited={limited} why={reply.notice} today={reply.allowance} questions={payload ? questionsFor(payload) : []} projectName={payload?.project.name ?? null} onQuestion={actions.onQuestion} pack={packOffer()} /></div>
      ) : (
        <>
          {failure && <p className={cn("ask-in", began && "mt-4 text-[15px]")}>{failureText(t, failure.kind, failure.retryAfterS, began)}</p>}
          {needsFallback && <Fallback reply={reply} payload={payload} actions={actions} />}
        </>
      )}

      {settled && reply.level?.used && reply.level.off && reply.level.used !== reply.level.off && <p className="mt-3 text-[13px] leading-5 text-crux-text-secondary">{t.effort.answeredWith({ used: t.effort[reply.level.used].label, off: t.effort[reply.level.off].label })}</p>}
      {settled && reply.unread && <p className="mt-3 text-[14px] leading-6 text-crux-text-secondary">{t.answer.partMissing}</p>}
      {settled && statements.some(({ section, sources }) => section && ACTS.has(section) && sources.length === 0) && <p lang={lang} className="mt-4 text-[13px] leading-5 text-crux-text-secondary">{said.unnumbered}</p>}
      {settled && trial && <p className="mt-4 text-[13px] leading-5 text-crux-text-secondary">{t.trial.canChange}</p>}

      {settled && elsewhere.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {elsewhere.slice(0, 3).map((id) => <button key={id} type="button" onClick={() => actions.onSeeGrade(id)} className="btn-crux btn-crux--outline">{t.chat.openProject({ project: nameOf(id) ?? t.chat.projectNumber({ id }) })}</button>)}
        </div>
      )}

      {settled && (began || !limited) && (
        <div className="-ml-3 mt-3 flex flex-wrap items-center">
          {(began || facts.length > 0) && <CopyButton text={answerText(reply, all, nameOf, t)} label={t.answer.copy} />}
          {latest && !turn.old && failure?.kind !== "refused" && <button type="button" onClick={() => actions.onRetry(turn)} className={QUIET_ACTION}><RotateCw aria-hidden size={15} />{t.common.tryAgain}</button>}
          {latest && !turn.old && reply.ask.mode === "ask" && <button type="button" onClick={() => actions.onEdit(turn)} className={QUIET_ACTION}><Pencil aria-hidden size={15} />{t.answer.edit}</button>}
        </div>
      )}

      {settled && latest && phase === "done" && actions.onGujarati && reply.ask.mode === "ask" && isGujarati(reply.ask.message) && (
        <p lang="gu" className="mt-3 text-[14px] leading-6 text-crux-text-secondary">{GUJARATI_OFFER.text} <button type="button" onClick={actions.onGujarati} className="-my-2.5 min-h-11 font-medium text-crux-green-dark underline underline-offset-4">{GUJARATI_OFFER.action}</button></p>
      )}

      {settled && latest && !limited && reply.allowance && reply.allowance.left <= 3 && phase === "done" && (
        <p className="mt-2 text-[13px] leading-5 text-crux-text-secondary">{reply.allowance.left === 0 ? t.answer.noneLeft : t.answer.freeLeft({ count: reply.allowance.left })} {t.limit.returns({ clock: resetClock(reply.allowance.resetsAt), date: formatDate(reply.allowance.resetsAt, t) })}</p>
      )}

      {settled && latest && followUps.length > 0 && (
        <ul aria-label={t.answer.askNext} className="ask-in mt-4 divide-y divide-crux-line border-y border-crux-line">
          {followUps.map((item) => (
            <li key={item.text}><button type="button" onClick={() => actions.onSay(item.text)} className="flex min-h-12 w-full touch-manipulation items-center justify-between gap-4 py-2.5 text-left text-[15px] leading-6 text-crux-text-primary transition-colors duration-150 hover:text-crux-green-dark motion-reduce:transition-none"><span>{item.text}{" "}<Uses followUp={item} asked={reply.level?.used ?? reply.ask.effort} /></span><ArrowRight aria-hidden size={16} className="shrink-0 text-crux-green-dark" /></button></li>
          ))}
        </ul>
      )}
    </div>
  );
}
