"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { trackEvent, trackPageView } from "@/lib/fg1/analytics";
import { PublicApiError } from "@/lib/fg1/api";
import { getFg1DataProvider, type DataSource } from "@/lib/fg1/provider";
import type { BuyerNeed, GradePayload, PublicIndexRow } from "@/lib/fg1/types";
import type { ServerGradeResult } from "@/lib/fg1-server";
import { buildAnswer, type Answer, type QuestionId } from "@/lib/ask/answers";
import { currentPass, keepAllowance, type Allowance, type Limited } from "@/lib/ask/allowance";
import { AgentError, askAgent, type AgentClaim, type AgentEvent, type AgentStatement, type FailureKind, type FollowUp } from "@/lib/ask/agent";
import type { Effort } from "@/lib/ask/effort";
import { readGrade } from "@/lib/ask/grades";
import { MAX_CHOICES, namesProject, readIntent, resolveMatches } from "@/lib/ask/intent";
import { refFrom, type ProjectRef } from "@/lib/ask/project-ref";
import { isGujarati, tagOf } from "@/lib/ask/language";
import type { Quote } from "@/lib/ask/quote";
import { shownPayload, storedPayload } from "@/lib/ask/shown";
import { useWords } from "@/lib/ask/words";
import type { Words } from "@/lib/ask/words/en";

export type ProjectStage =
  | "loading" | "grading" | "graded" | "not_graded" | "uncovered" | "suppressed" | "failed";

export interface ProjectReply {
  type: "project";
  projectId: string;
  name: string;
  stage: ProjectStage;
  payload: GradePayload | null;
  source?: DataSource;
  /** The grading steps play once, when the project is first opened in this tab. */
  showSteps: boolean;
}

/** What was asked, kept so the same question can be tried again or changed. In memory only, like the whole chat. */
export interface AgentAsk {
  message: string;
  quote: Quote | null;
  mode: "ask" | "check_claims";
  /** The project it was about when it was asked. */
  project: { id: string; name: string } | null;
  need: BuyerNeed | null;
  effort: Effort;
}

export interface AgentReply {
  type: "agent";
  ask: AgentAsk;
  phase: "working" | "done" | "stopped" | "failed";
  /** What the service said it was doing, in order. */
  steps: string[];
  /** True while the newest step came after the newest statement. */
  stepIsNews: boolean;
  statements: AgentStatement[];
  claims: AgentClaim[];
  followUps: FollowUp[];
  outcome: "answered" | "declined" | "unavailable" | null;
  notice: string | null;
  failure: { kind: FailureKind; retryAfterS: number | null } | null;
  allowance: Allowance | null;
  limited: Limited | null;
  /** Something arrived that could not be shown. The reader is told. */
  unread: boolean;
}

export type Reply =
  | ProjectReply
  | AgentReply
  | { type: "searching"; query: string }
  | { type: "choose"; query: string; rows: PublicIndexRow[]; more: boolean; exact: boolean }
  | { type: "no_match"; query: string }
  | { type: "unreachable"; query: string }
  | { type: "stopped"; retry: Request }
  | { type: "pointer"; advice: boolean }
  | { type: "answer"; answer: Answer };

type Request = { query: string } | { projectId: string; name: string };

export interface Turn {
  id: number;
  /** What the buyer said. Null for a shared link, which opens on CRUX's reply. */
  said: string | null;
  reply: Reply;
}

/** As kept: records as they were stored, and an answer as its question. Its words are built when it is shown. */
type StoredTurn = Omit<Turn, "reply"> & {
  reply: Exclude<Reply, { type: "answer" }> | { type: "answer"; question: QuestionId; payload: GradePayload };
};

/** One turn in the reader's language. An unchanged turn stays the same object. */
const shownTurns = new WeakMap<StoredTurn, { words: Words; turn: Turn }>();
function shownTurn(kept: StoredTurn, words: Words): Turn {
  const known = shownTurns.get(kept);
  if (known?.words === words) return known.turn;
  const { reply } = kept;
  const turn: Turn = reply.type === "answer" ? { ...kept, reply: { type: "answer", answer: buildAnswer(reply.question, shownPayload(reply.payload, words), words) } }
    : reply.type === "project" ? { ...kept, reply: { ...reply, name: reply.name || words.chat.projectNumber({ id: reply.projectId }), payload: reply.payload && shownPayload(reply.payload, words) } }
      : { ...kept, reply };
  shownTurns.set(kept, { words, turn });
  return turn;
}

type OpenEvent = { name: "search" | "chip_used" | "surprise_me"; tag?: string; queryLength?: number };

function fromServer(projectId: string, result: ServerGradeResult): ProjectReply {
  const payload = "payload" in result ? result.payload : null;
  const base = { type: "project" as const, projectId, name: payload?.project.name ?? "", payload, showSteps: false };
  if (result.kind === "graded") return { ...base, stage: "graded" };
  if (result.kind === "suppressed") return { ...base, stage: "suppressed" };
  if (result.kind === "unavailable") return { ...base, stage: "loading" };
  return { ...base, stage: payload ? "not_graded" : "uncovered" };
}

const starting = (ask: AgentAsk): AgentReply => ({
  type: "agent", ask, phase: "working", steps: [], stepIsNews: false, statements: [], claims: [], followUps: [],
  outcome: null, notice: null, failure: null, allowance: null, limited: null, unread: false,
});

function withEvent(reply: AgentReply, event: AgentEvent): AgentReply {
  switch (event.type) {
    case "status": return reply.steps.at(-1) === event.text ? reply : { ...reply, steps: [...reply.steps, event.text].slice(-20), stepIsNews: true };
    case "statement": return { ...reply, statements: [...reply.statements, event.statement], stepIsNews: false };
    case "claim": return { ...reply, claims: [...reply.claims.filter((claim) => claim.id !== event.claim.id), event.claim], stepIsNews: false };
    case "follow_ups": return { ...reply, followUps: event.items };
  }
}

/** After the service says it is off, typed questions go straight to the plain answers for this long. */
const OFF_MS = 60_000;
/** Deciding whether a message only names a project must never hold a question up. */
const LOOKUP_MS = 600;

/** An offline latch with an empty bundle must read as "can't reach it", never as "no such project". */
async function reachableProvider() {
  const provider = getFg1DataProvider();
  const index = provider.isOffline ? await provider.retryOnline() : await provider.getIndex();
  if (index.data.rows.length === 0) throw new Error("The project index is empty.");
  return provider;
}

/**
 * The whole conversation, held in memory only. Nothing here is written to
 * storage or sent anywhere: closing or reloading the tab ends the chat.
 */
export function useAskThread(options: {
  initial?: { projectId: string; result: ServerGradeResult };
  /** Called with each project that opens, so the address bar can follow it. */
  onProject: (projectId: string) => void;
  /** Typed questions go to the answering service. Off: plain rules decide what a message means. */
  live?: boolean;
}) {
  const { initial, onProject, live = false } = options;
  const words = useWords();
  const [kept, setTurns] = useState<StoredTurn[]>(() =>
    initial ? [{ id: 1, said: null, reply: fromServer(initial.projectId, initial.result) }] : [],
  );
  const turns = useMemo(() => kept.map((turn) => shownTurn(turn, words)), [kept, words]);
  /** One project card is open at a time; suggested questions are about that one. */
  const [openId, setOpenId] = useState<number | null>(initial ? 1 : null);
  /** The project the conversation is about now. It can move on without that project's card being open. */
  const [focus, setFocus] = useState<ProjectRef | null>(() => {
    const payload = initial && "payload" in initial.result ? initial.result.payload : null;
    return payload ? refFrom(payload) : null;
  });
  const nextId = useRef(2);
  /** The sealed token for the conversation so far, and the one each question was asked with. */
  const token = useRef<string | null>(null);
  const tokenBefore = useRef(new Map<number, string | null>());
  const running = useRef<{ id: number; line: AbortController } | null>(null);
  const offUntil = useRef(0);
  /** Turns whose request was stopped or cleared. A late response for them is dropped. */
  const cancelled = useRef(new Set<number>());
  const latest = useRef(1);

  const setReply = useCallback((id: number, reply: StoredTurn["reply"]) => {
    if (cancelled.current.has(id)) return;
    setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, reply } : turn)));
  }, []);

  const addTurn = useCallback((said: string | null, reply: StoredTurn["reply"]) => {
    const id = nextId.current++;
    latest.current = id;
    setTurns((current) => [...current, { id, said, reply }]);
    return id;
  }, []);

  const loadProject = useCallback(async (id: number, projectId: string, name: string) => {
    const base = { type: "project" as const, projectId, name, payload: null, showSteps: true };
    setReply(id, { ...base, stage: "loading" });
    setOpenId(id);
    try {
      await reachableProvider();
      const response = await readGrade(projectId);
      if (cancelled.current.has(id)) return;
      if (response.offline) trackEvent("offline_mode", { project_id: projectId });
      const { status, payload } = response;
      if (latest.current === id) setFocus(refFrom(payload));
      const loaded = { ...base, name: payload.project.name || name, payload, source: response.source };
      if (status === "graded") setReply(id, { ...loaded, stage: "grading" });
      else {
        setReply(id, { ...loaded, stage: "not_graded" });
        trackEvent("grade_viewed", { project_id: projectId });
      }
      if (latest.current === id) onProject(projectId);
      trackPageView({ project_id: projectId });
    } catch (error) {
      if (error instanceof PublicApiError && error.kind === "not_found") {
        setReply(id, { ...base, stage: error.options.retryable ? "suppressed" : "uncovered" });
      } else setReply(id, { ...base, stage: "failed" });
    }
  }, [onProject, setReply]);

  const openProject = useCallback((row: Pick<PublicIndexRow, "id" | "n">, event: OpenEvent = { name: "search" }, said = row.n) => {
    trackEvent(event.name, { project_id: row.id, tag: event.tag, query_len: event.queryLength });
    const id = addTurn(said, { type: "searching", query: row.n });
    void loadProject(id, row.id, row.n);
  }, [addTurn, loadProject]);

  const search = useCallback(async (id: number, query: string) => {
    setReply(id, { type: "searching", query });
    try {
      const provider = await reachableProvider();
      const { data } = await provider.search(query, { limit: MAX_CHOICES + 1 });
      if (cancelled.current.has(id)) return;
      const found = resolveMatches(query, data);
      if (found.kind === "open") {
        trackEvent("search", { project_id: found.row.id, query_len: query.length });
        void loadProject(id, found.row.id, found.row.n);
      } else if (found.kind === "choose") {
        setReply(id, { type: "choose", query, rows: found.rows, more: found.more, exact: found.exact });
      } else {
        trackEvent("search_no_result", { query_len: query.length });
        setReply(id, { type: "no_match", query });
      }
    } catch {
      setReply(id, { type: "unreachable", query });
    }
  }, [loadProject, setReply]);

  const openTurn = turns.find((turn) => turn.id === openId);
  const openReply = openTurn?.reply.type === "project" ? openTurn.reply : null;
  /** The finished project the suggested questions are about, if there is one. */
  const subject = openReply && (openReply.stage === "graded" || openReply.stage === "not_graded") ? openReply.payload : null;

  const ask = useCallback((question: QuestionId, payload: GradePayload) => {
    addTurn(words.questions[question], { type: "answer", question, payload: storedPayload(payload) });
  }, [addTurn, words]);

  /** The rules used when no answering service is there: a suggested question, a name to look up, or a pointer. */
  const sendPlain = (id: number, text: string, ask?: AgentAsk) => {
    const intent = readIntent(text, words);
    if (ask && intent.kind === "question") {
      // The service is off. The question stays an open one, with the nearest stored answer under it.
      setReply(id, { ...starting(ask), phase: "failed", failure: { kind: "off", retryAfterS: null } });
      return;
    }
    if (intent.kind === "suggested" && subject) setReply(id, { type: "answer", question: intent.question, payload: storedPayload(subject) });
    else if (intent.kind === "search") void search(id, intent.query);
    else setReply(id, { type: "pointer", advice: intent.kind === "question" && intent.advice });
  };

  const patchAgent = useCallback((id: number, line: AbortController, change: (reply: AgentReply) => AgentReply) => {
    // Only the question now running may write. A stopped or replaced one has nothing more to say.
    if (running.current?.line !== line) return;
    setTurns((current) => current.map((turn) => (turn.id === id && turn.reply.type === "agent" ? { ...turn, reply: change(turn.reply) } : turn)));
  }, []);

  /** Ends whatever answer is being written, keeping what has arrived. */
  const halt = useCallback(() => {
    const work = running.current;
    if (!work) return;
    running.current = null;
    work.line.abort();
    setTurns((current) => current.map((turn) => (turn.id === work.id && turn.reply.type === "agent" && turn.reply.phase === "working"
      ? { ...turn, reply: { ...turn.reply, phase: "stopped" } } : turn)));
  }, []);

  // Leaving the page ends the work on the server too. React can also take a page down and put it straight back (it
  // does so on every first visit while developing), and a question handed over from the landing page is already
  // running by then. So the work ends only if the page has not come back at once.
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    clearTimeout(leaving.current);
    return () => { leaving.current = setTimeout(() => { running.current?.line.abort(); running.current = null; }, 0); };
  }, []);

  const runAgent = async (id: number, ask: AgentAsk) => {
    const line = new AbortController();
    running.current = { id, line };
    cancelled.current.delete(id);
    const thread = tokenBefore.current.get(id) ?? null;
    setReply(id, starting(ask));
    if (ask.mode === "ask" && !ask.quote) {
      const query = await Promise.race([
        namesProject(ask.message, getFg1DataProvider()),
        new Promise<null>((resolve) => { setTimeout(resolve, LOOKUP_MS, null); }),
      ]).catch(() => null);
      if (running.current?.line !== line) return;
      if (query) {
        running.current = null;
        void search(id, query);
        return;
      }
    }
    try {
      const done = await askAgent({
        // Someone who writes in Gujarati is answered in it, whatever language the screen is in. A pasted message is not theirs.
        lang: ask.mode === "ask" && isGujarati(ask.message) ? "gu" : tagOf(words),
        visitor: currentPass(),
        message: ask.message, projectId: ask.project?.id ?? null, thread, need: ask.need, mode: ask.mode, effort: ask.effort,
        quote: ask.quote && { text: ask.quote.text, about: ask.quote.about, projectId: ask.quote.projectId },
      }, { signal: line.signal, words, onEvent: (event) => patchAgent(id, line, (reply) => withEvent(reply, event)) });
      // Kept even when nobody waits for this answer any more: the question was used.
      keepAllowance(done.visitor, done.allowance);
      if (running.current?.line !== line) return;
      if (done.thread) token.current = done.thread;
      patchAgent(id, line, (reply) => ({ ...reply, phase: "done", outcome: done.outcome, notice: done.notice, allowance: done.allowance, limited: done.limited, unread: done.unread }));
      const about = done.projectId;
      if (about && about !== ask.project?.id) {
        const index = await getFg1DataProvider().getIndex().catch(() => null);
        const row = index?.data.rows.find((item) => item.id === about);
        if (row && latest.current === id) setFocus({ id: row.id, name: row.n, builder: row.b, area: row.a ?? row.d });
      }
    } catch (error) {
      if (running.current?.line !== line) return;
      const failure = error instanceof AgentError ? { kind: error.kind, retryAfterS: error.retryAfterS } : { kind: "network" as const, retryAfterS: null };
      if (failure.kind === "off") offUntil.current = Date.now() + OFF_MS;
      patchAgent(id, line, (reply) => ({ ...reply, phase: "failed", failure }));
      if (failure.kind === "off" && ask.mode === "ask" && !ask.quote) sendPlain(id, ask.message, ask);
    } finally {
      if (running.current?.line === line) running.current = null;
    }
  };

  /** Look a name up in the index, whatever else it might mean. */
  const look = (query: string) => { halt(); void search(addTurn(query, { type: "searching", query }), query); };

  /** One message from the box. A second one while an answer is being written ends the first. */
  const send = (text: string, extra: { quote?: Quote | null; need?: BuyerNeed | null; effort?: Effort; about?: { id: string; name: string } } = {}) => {
    const { quote = null, need = null, effort = "medium" } = extra;
    halt();
    const about = extra.about ?? (focus && { id: focus.id, name: focus.name });
    const ask: AgentAsk = { message: text, quote, mode: "ask", project: about, need, effort };
    if (extra.about && extra.about.id !== focus?.id) setFocus({ builder: null, area: null, ...extra.about });
    const id = addTurn(text, starting(ask));
    tokenBefore.current.set(id, token.current);
    if (live && (quote || Date.now() >= offUntil.current)) void runAgent(id, ask);
    else sendPlain(id, text, live ? ask : undefined);
  };

  /** Put a message someone was sent beside the record of one project. */
  const checkClaims = (message: string, project: { id: string; name: string }, effort: Effort = "medium") => {
    halt();
    if (project.id !== focus?.id) setFocus({ builder: null, area: null, ...project });
    const ask: AgentAsk = { message, quote: null, mode: "check_claims", project, need: null, effort };
    const id = addTurn(message, starting(ask));
    tokenBefore.current.set(id, token.current);
    void runAgent(id, ask);
  };

  /** Ask the last question again in different words. Its old answer goes, and so does what it added to the conversation. */
  const revise = (id: number, text: string, quote: Quote | null, effort: Effort) => {
    const turn = turns.find((item) => item.id === id);
    if (turn?.reply.type !== "agent") return;
    halt();
    token.current = tokenBefore.current.get(id) ?? null;
    const ask = { ...turn.reply.ask, message: text, quote, effort };
    setTurns((current) => current.map((item) => (item.id === id ? { ...item, said: text } : item)));
    void runAgent(id, ask);
  };

  /** Run a failed or stopped request again, in place. */
  const retry = (turn: Turn) => {
    cancelled.current.delete(turn.id);
    const { reply } = turn;
    if (reply.type === "agent") {
      halt();
      if (turn.id === latest.current) token.current = tokenBefore.current.get(turn.id) ?? null;
      void runAgent(turn.id, reply.ask);
    } else if (reply.type === "project") void loadProject(turn.id, reply.projectId, reply.name);
    else if (reply.type === "unreachable") void search(turn.id, reply.query);
    else if (reply.type === "stopped") {
      if ("query" in reply.retry) void search(turn.id, reply.retry.query);
      else void loadProject(turn.id, reply.retry.projectId, reply.retry.name);
    }
  };

  const last = turns.at(-1);
  const busy = last !== undefined && ((last.reply.type === "agent" && last.reply.phase === "working") || last.reply.type === "searching" || (last.reply.type === "project" && last.reply.stage === "loading"));

  const stop = () => {
    if (!last || !busy) return;
    const { reply } = last;
    if (reply.type === "agent") {
      halt();
      return;
    }
    const request: Request = reply.type === "project"
      ? { projectId: reply.projectId, name: reply.name }
      : { query: reply.type === "searching" ? reply.query : "" };
    setReply(last.id, { type: "stopped", retry: request });
    cancelled.current.add(last.id);
  };

  const gradingDone = useCallback((id: number, payload: GradePayload) => {
    setTurns((current) => current.map((turn) =>
      turn.id === id && turn.reply.type === "project" && turn.reply.stage === "grading"
        ? { ...turn, reply: { ...turn.reply, stage: "graded" } }
        : turn));
    trackEvent("grade_viewed", { project_id: payload.project.project_id });
  }, []);

  /** Reopen an earlier project. Its steps have already played, so only the card returns. */
  const reopen = (id: number) => {
    setTurns((current) => current.map((turn) =>
      turn.id === id && turn.reply.type === "project"
        ? { ...turn, reply: { ...turn.reply, showSteps: false, stage: turn.reply.stage === "grading" ? "graded" : turn.reply.stage } }
        : turn));
    setOpenId(id);
  };

  /** A newer grade was found for the open card. It takes the old one's place, and nothing else moves. */
  const refresh = (id: number, payload: GradePayload) => {
    setTurns((current) => current.map((turn) => (turn.id === id && turn.reply.type === "project"
      ? { ...turn, reply: { ...turn.reply, payload: storedPayload(payload), showSteps: false, stage: payload.display_mode === "not_graded" ? "not_graded" : "graded" } }
      : turn)));
  };

  /** Leaving the chat: finish any steps still playing, so coming back does not replay them. */
  const settle = useCallback(() => {
    setTurns((current) => current.map((turn) =>
      turn.reply.type === "project" && turn.reply.showSteps && turn.reply.stage !== "loading"
        ? { ...turn, reply: { ...turn.reply, showSteps: false, stage: turn.reply.stage === "grading" ? "graded" : turn.reply.stage } }
        : turn));
  }, []);

  const reset = () => {
    halt();
    token.current = null;
    tokenBefore.current.clear();
    setFocus(null);
    turns.forEach((turn) => cancelled.current.add(turn.id));
    setTurns([]);
    setOpenId(null);
  };

  return { turns, openId, subject, busy, focus, setFocus, send, look, checkClaims, revise, refresh, openProject, ask, retry, stop, gradingDone, reopen, settle, reset, loadProject };
}
