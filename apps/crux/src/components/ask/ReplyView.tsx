"use client";

import type { ReactNode } from "react";
import { ChevronDown, RotateCw } from "lucide-react";
import { GradeView, GradingPanel, NotGradedView, NotifyForm, ShareButtons } from "@/components/fg1";
import { submitNotify } from "@/components/free-grade/writes";
import { trackEvent } from "@/lib/fg1/analytics";
import type { GradePayload, PublicIndexRow } from "@/lib/fg1/types";
import { NO_ADVICE } from "@/lib/ask/answers";
import { MAX_CHOICES } from "@/lib/ask/intent";
import { refFrom, type ProjectRef } from "@/lib/ask/project-ref";
import { isTrial } from "@/lib/ask/trial";
import { payloadResult } from "@/lib/fg1/result";
import { AgentAnswer, type AgentActions } from "./AgentAnswer";
import { AnswerView } from "./AnswerView";
import { ClaimBox } from "./ClaimCheck";
import { ProjectPicker } from "./ProjectPicker";
import { RecordExtras } from "./RecordExtras";
import { StartingPoints } from "./StartingPoints";
import type { ProjectReply, Reply, Turn } from "./useAskThread";

export interface ReplyActions extends Omit<AgentActions, "onRetry"> {
  onPick: (row: PublicIndexRow) => void;
  onRetry: (turn: Turn) => void;
  onReopen: (id: number) => void;
  onGradingDone: (id: number, payload: GradePayload) => void;
  onPlayingChange: (playing: boolean) => void;
  /** Save, Compare and Checklist for one project. Always below the result, never in place of any of it. */
  tools: (project: ProjectRef, only?: "checklist") => ReactNode;
  /** Ask about a project from its own card. Null while typed questions are off. */
  onAsk: ((question: string, project: { id: string; name: string }) => void) | null;
  onCheckClaims: (text: string, project: { id: string; name: string }) => void;
  /** Swap the card for the newer grade that was found. */
  onUpdate: (id: number) => void;
}

/** What a reply needs to know about the rest of the conversation. */
export interface ReplyContext {
  latest: boolean;
  /** The stored record of the project in focus. */
  payload: GradePayload | null;
  openProjectId: string | null;
  nameOf: (id: string) => string | null;
  /** Set when the open card's grade has been replaced on the server. */
  updated: boolean;
  /** The newest grade known for a project, by id. */
  gradeIdOf: (id: string) => string | null;
}

const notified = (projectId?: string) => trackEvent("notify_signup", { project_id: projectId });

export function outcome(reply: ProjectReply): string {
  if (reply.stage === "graded" || reply.stage === "grading") {
    return reply.payload ? payloadResult(reply.payload) : "Scorecard";
  }
  if (reply.stage === "not_graded") return "Not graded yet";
  if (reply.stage === "uncovered") return "Not in our records yet";
  if (reply.stage === "suppressed") return "Temporarily unavailable";
  return "Not loaded";
}

function Text({ children }: { children: ReactNode }) {
  return <div className="ask-in max-w-[68ch] text-[16px] leading-7 text-crux-text-primary">{children}</div>;
}

function Waiting({ children }: { children: ReactNode }) {
  return (
    <p className="flex min-h-7 items-center gap-3 text-[16px] leading-7 text-crux-text-secondary">
      <span aria-hidden className="ask-wait h-2.5 w-2.5 shrink-0 rounded-full bg-crux-green" />
      {children}
    </p>
  );
}

function Retry({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="btn-crux btn-crux--outline mt-4">
      <RotateCw aria-hidden size={16} />Try again
    </button>
  );
}

function ProjectView({ turn, reply, open, context, actions }: { turn: Turn; reply: ProjectReply; open: boolean; context: ReplyContext; actions: ReplyActions }) {
  const { payload, projectId, name, stage } = reply;

  if (stage === "loading") return <Waiting>Finding the stored checks for {name}…</Waiting>;

  if (!open) {
    return (
      <button
        type="button"
        aria-expanded={false}
        onClick={() => actions.onReopen(turn.id)}
        className="flex min-h-14 w-full items-center gap-4 rounded-[var(--radius-panel)] border border-crux-border bg-white px-5 py-2.5 text-left transition-colors duration-150 hover:bg-crux-green-tint motion-reduce:transition-none"
      >
        <span className="min-w-0 flex-1 break-words text-[15px] font-medium text-crux-text-primary">{name}</span>
        <span className="shrink-0 text-[13px] text-crux-text-secondary">{outcome(reply)}</span>
        <ChevronDown aria-hidden size={18} className="shrink-0 text-crux-text-secondary" />
      </button>
    );
  }

  const project = { id: projectId, name: payload?.project.name ?? name };
  const { onAsk } = actions;
  const guidance = payload && onAsk && (
    <>
      <StartingPoints payload={payload} onAsk={(question) => onAsk(question, project)} className="mt-8" />
      <ClaimBox projects={[project]} onCheck={actions.onCheckClaims} className="my-8" />
    </>
  );
  const update = context.updated && (
    <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-crux-green-dark bg-crux-green-tint py-2 pl-5 pr-2 text-[14px] leading-6 text-crux-green-deep">
      <span>This grade was updated.</span>
      <button type="button" onClick={() => actions.onUpdate(turn.id)} className="btn-crux"><RotateCw aria-hidden size={16} />Reload</button>
    </div>
  );

  if (payload && (stage === "grading" || stage === "graded")) {
    return (
      <>
        {update}
        {reply.source === "fixture" && <p className="mb-3 text-[13px] text-crux-text-secondary">Development fixture data.</p>}
        {reply.source === "booth" && <p className="mb-3 text-[13px] text-crux-warning">Offline mode: showing the bundled booth copy.</p>}
        {isTrial(projectId) && (
          <p role="note" className="mb-5 rounded-[var(--radius-card)] border border-crux-border bg-white px-5 py-3.5 text-[14px] leading-6 text-crux-text-primary">
            <strong className="font-semibold">Test data. </strong>This result, including any letter and any Land score, is a trial and not final. It can change.
          </p>
        )}
        {reply.showSteps && (
          <GradingPanel
            className="mb-5"
            payload={payload}
            onComplete={(done) => actions.onGradingDone(turn.id, done)}
            onPlayingChange={actions.onPlayingChange}
            onAnimationCompleted={(id) => trackEvent("animation_completed", { project_id: id })}
            onAnimationSkipped={(id) => trackEvent("animation_skipped", { project_id: id })}
          />
        )}
        {stage === "graded" && (
          <div className={reply.showSteps ? "ask-in ask-landed" : undefined}>
            <GradeView
              className="bg-transparent!"
              payload={payload}
              actions={
                <div className="space-y-3">
                {actions.tools(refFrom(payload))}
                <ShareButtons
                  projectId={projectId}
                  projectName={payload.project.name}
                  shareText="CRUX Preview — stored public records, not a valuation."
                  onShare={(_channel, id) => trackEvent("share", { project_id: id })}
                />
                </div>
              }
              afterSummary={guidance}
              onSubmitNotify={submitNotify}
              onNotify={notified}
              onCheckExpanded={(checkId) => trackEvent("check_expanded", { project_id: projectId, tag: checkId })}
            />
            <RecordExtras payload={payload} />
            <p className="mt-5 break-all font-mono text-[11px] leading-5 text-crux-text-muted">Method {payload.methodology.version}, {payload.methodology.hash}</p>
          </div>
        )}
      </>
    );
  }

  if (payload && stage === "not_graded") {
    return (
      <>
        {update}
        {reply.source === "fixture" && <p className="mb-3 text-[13px] text-crux-text-secondary">Development fixture data.</p>}
        <NotGradedView className="ask-in bg-transparent! p-0! [&>div]:max-w-none" payload={payload} afterSummary={guidance} onSubmitNotify={submitNotify} onNotify={notified} />
        <div className="mt-6">{actions.tools(refFrom(payload))}</div>
        <RecordExtras payload={payload} />
      </>
    );
  }

  if (stage === "uncovered") {
    return (
      <Text>
        <h1 className="t-h3">Not in our records yet</h1>
        <p className="mt-3">{reply.reason} Leave your email if you want a notification when this project is available.</p>
        <NotifyForm className="mt-5 max-w-md" projectId={projectId} onSubmit={submitNotify} onNotify={notified} />
      </Text>
    );
  }

  if (stage === "suppressed") {
    return (
      <Text>
        <h1 className="t-h3">Temporarily unavailable</h1>
        <p className="mt-3">{reply.reason} You can type another project below.</p>
      </Text>
    );
  }

  return (
    <Text>
      <h1 className="t-h3">We couldn’t open {name}</h1>
      <p className="mt-3">The project service is unavailable right now. Nothing has been graded or guessed.</p>
      <Retry onClick={() => actions.onRetry(turn)} />
    </Text>
  );
}

function chooseLead(reply: Extract<Reply, { type: "choose" }>): string {
  if (!reply.exact) return `Nothing matches “${reply.query}” exactly. Did you mean one of these?`;
  if (reply.more) return `More than ${MAX_CHOICES} projects match “${reply.query}”. These are the closest. Add the builder or area to narrow it down.`;
  return `${reply.rows.length} projects match “${reply.query}”. Which one?`;
}

export function ReplyView({ turn, open, hasSubject, context, actions }: { turn: Turn; open: boolean; hasSubject: boolean; context: ReplyContext; actions: ReplyActions }) {
  const { reply } = turn;
  switch (reply.type) {
    case "project":
      return <ProjectView turn={turn} reply={reply} open={open} context={context} actions={actions} />;
    case "agent":
      return <AgentAnswer turn={turn} reply={reply} {...context} actions={actions} />;
    case "answer":
      return (
        <>
          <AnswerView answer={reply.answer} />
          {(context.gradeIdOf(reply.answer.projectId) ?? reply.answer.gradeId) !== reply.answer.gradeId && <p className="mt-4 text-[13px] leading-5 text-crux-text-secondary">This answer is from before the grade was updated. Ask again for the present one.</p>}
          {reply.answer.question === "ask_builder" && reply.answer.points.length > 0 && (
            <div className="mt-5">{actions.tools({ id: reply.answer.projectId, name: reply.answer.projectName, builder: null, area: null }, "checklist")}</div>
          )}
        </>
      );
    case "searching":
      return <Waiting>Looking for {reply.query}…</Waiting>;
    case "choose":
      return (
        <div className="ask-in">
          <p className="mb-4 text-[16px] leading-7 text-crux-text-primary">{chooseLead(reply)}</p>
          <ProjectPicker rows={reply.rows} onPick={actions.onPick} />
        </div>
      );
    case "no_match":
      return (
        <Text>
          <p>“{reply.query}” is not in the Ahmedabad catalog yet, so there is no grade to show. Check the spelling, or try the builder or area.</p>
          <p className="mt-3">Leave your email if you want to hear when more projects are added. This does not start a new grading request.</p>
          <NotifyForm className="mt-5 max-w-md" query={reply.query.slice(0, 80)} onSubmit={submitNotify} onNotify={notified} />
        </Text>
      );
    case "unreachable":
      return (
        <Text>
          <p>The project service is unavailable right now, so CRUX can’t look up “{reply.query}”. No grade has been guessed.</p>
          <Retry onClick={() => actions.onRetry(turn)} />
        </Text>
      );
    case "stopped":
      return (
        <Text>
          <p>Stopped. Nothing was graded.</p>
          <Retry onClick={() => actions.onRetry(turn)} />
        </Text>
      );
    case "pointer":
      return (
        <Text>
          {reply.advice && <p className="mb-3">{NO_ADVICE}</p>}
          <p>
            Typed questions can’t be answered yet. {hasSubject
              ? "Tap one of the questions below, or type another project name."
              : "Type a project, builder or area to see what its records say."}
          </p>
        </Text>
      );
  }
}
