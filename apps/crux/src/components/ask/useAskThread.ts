"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { trackEvent, trackPageView } from "@/lib/fg1/analytics";
import { PublicApiError } from "@/lib/fg1/api";
import { getFg1DataProvider, type DataSource } from "@/lib/fg1/provider";
import type { BuyerNeed, GradePayload, PublicIndexRow } from "@/lib/fg1/types";
import type { ServerGradeResult } from "@/lib/fg1-server";
import { buildAnswer, questionsFor, type Answer, type QuestionId } from "@/lib/ask/answers";
import { currentPass, keepAllowance, keepMonth, keepPass, type Allowance, type Limited } from "@/lib/ask/allowance";
import { AgentError, askAgent, type AgentClaim, type AgentEvent, type AnsweredLevel, type AgentStatement, type FailureKind, type FollowUp, type KeptAnswer } from "@/lib/ask/agent";
import type { ChatStore, OldChat, OldTurn, ReadyKey } from "@/lib/ask/chats";
import type { Effort } from "@/lib/ask/effort";
import { readGrade } from "@/lib/ask/grades";
import { MAX_CHOICES, namesProject, readIntent, resolveMatches } from "@/lib/ask/intent";
import { refFrom, type ProjectRef } from "@/lib/ask/project-ref";
import { isGujarati, tagOf } from "@/lib/ask/language";
import type { Quote } from "@/lib/ask/quote";
import { shownPayload, storedPayload } from "@/lib/ask/shown";
import { useWords } from "@/lib/ask/words";
import { usage } from "@/lib/ask/usage";
import { live as switches } from "@/lib/live/live";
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
  /** The grading steps play when someone opens the project here, and not for a shared link or a saved chat. */
  showSteps: boolean;
  /** How many times it was opened again from this chat. Each one plays the steps from the start. */
  replay?: number;
}

/** What was asked, kept so the same question can be tried again or changed. */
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
  /** Facts from the records, shown before the AI’s part, and how many lines stood on the page before them. */
  facts: AgentStatement[];
  factsAt: number;
  claims: AgentClaim[];
  followUps: FollowUp[];
  outcome: "answered" | "declined" | "unavailable" | null;
  notice: string | null;
  failure: { kind: FailureKind; retryAfterS: number | null } | null;
  allowance: Allowance | null;
  limited: Limited | null;
  level: AnsweredLevel | null;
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
  /** An old answer that cannot be shown: its project is hidden now, the record no longer has it, or it did not load. */
  | { type: "held"; why: "hidden" | "changed" | "unread" }
  | { type: "answer"; answer: Answer };

/** From a saved chat: when it was given, and the projects graded again since. */
export interface OldAnswer { at: string; again: boolean; since: { id: string; name: string | null }[] }

type Request = { query: string } | { projectId: string; name: string };

export interface Turn {
  id: number;
  /** What the buyer said. Null for a shared link, which opens on CRUX's reply. */
  said: string | null;
  reply: Reply;
  /** What the account said about saving this answer. */
  kept?: KeptAnswer | null;
  old?: OldAnswer;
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
  type: "agent", ask, phase: "working", steps: [], stepIsNews: false, statements: [], facts: [], factsAt: 0, claims: [], followUps: [],
  outcome: null, notice: null, failure: null, allowance: null, limited: null, level: null, unread: false,
});

function withEvent(reply: AgentReply, event: Exclude<AgentEvent, { type: "pass" }>): AgentReply {
  switch (event.type) {
    case "status": return reply.steps.at(-1) === event.text ? reply : { ...reply, steps: [...reply.steps, event.text].slice(-20), stepIsNews: true };
    case "statement": return { ...reply, statements: [...reply.statements, event.statement], stepIsNews: false };
    case "facts": return { ...reply, facts: event.items, factsAt: reply.statements.length };
    case "claim": return { ...reply, claims: [...reply.claims.filter((claim) => claim.id !== event.claim.id), event.claim], stepIsNews: false };
    case "follow_ups": return { ...reply, followUps: event.items };
  }
}

/** A saved answer keeps the facts among its lines, at their place. */
function inBox(lines: AgentStatement[]): Pick<AgentReply, "statements" | "facts" | "factsAt"> {
  const first = lines.findIndex(({ early }) => early);
  return { statements: lines.filter(({ early }) => !early), facts: lines.filter(({ early }) => early), factsAt: Math.max(0, first) };
}

/** An answer from a saved chat, as it was. One this page writes itself is written again from the record of today. */
function fromAccount(turn: OldTurn, grades: ReadonlyMap<string, GradePayload>, words: Words): Omit<StoredTurn, "id"> {
  const again = turn.mode === "ready";
  const old: OldAnswer = { at: turn.at, again, since: turn.projects.flatMap(({ id, name, updatedSince }) => (updatedSince ? [{ id, name }] : [])) };
  const kept: KeptAnswer | null = null;
  const about = turn.projects.at(-1);
  if (turn.ready) {
    const { key, projectId } = turn.ready;
    const name = turn.projects.find(({ id }) => id === projectId)?.name ?? words.chat.projectNumber({ id: projectId });
    const said = key === null || key === "open" ? name : words.questions[key];
    const payload = grades.get(projectId);
    if (turn.withheld) return { said, old, kept, reply: { type: "held", why: "hidden" } };
    if (key === "open") return { said, old, kept, reply: { type: "project", projectId, name, payload: payload ?? null, showSteps: false, stage: !payload ? "failed" : payload.display_mode === "not_graded" ? "not_graded" : "graded" } };
    if (!payload) return { said, old, kept, reply: { type: "held", why: "unread" } };
    if (!key || !questionsFor(payload).includes(key)) return { said, old, kept, reply: { type: "held", why: "changed" } };
    return { said, old, kept, reply: { type: "answer", question: key, payload } };
  }
  const ask: AgentAsk = {
    message: turn.question, mode: turn.mode === "check_claims" ? "check_claims" : "ask", effort: turn.effort, need: null,
    project: about ? { id: about.id, name: about.name ?? words.chat.projectNumber({ id: about.id }) } : null,
    quote: turn.quote ? { text: turn.quote, about: { type: "text" }, projectId: about?.id ?? null, shortened: false } : null,
  };
  return {
    said: turn.question || null, old, kept,
    reply: turn.withheld ? { type: "held", why: "hidden" }
      : { ...starting(ask), phase: "done", outcome: "answered", ...inBox(turn.statements), claims: turn.claims, notice: turn.notice },
  };
}

/** After the service says it is off, typed questions go straight to the plain answers for this long. */
const OFF_MS = 60_000;
/** Deciding whether a message only names a project must never hold a question up. */
const LOOKUP_MS = 600;
/** A chat's first ready-made answer starts it in the account. A question right behind it waits this long to join it. */
const JOIN_MS = 3000;
/** The service forgets a conversation after two hours. Before that, a saved one is taken up again from the account. */
const THREAD_MS = 110 * 60_000;
/** The service hears of a stopped answer at once, and has it counted within this. */
const SETTLES_MS = 1500;
/** An answer that was still being saved when it ended is looked for once more. */
const LATE_MS = 5000;
/** A sealed conversation, when it was given, and which question it came from. */
interface Sealed { thread: string | null; at: number; press: number }
const NONE: Sealed = { thread: null, at: 0, press: 0 };
const lasting = (sealed: Sealed, chatId: string | null) => (chatId && Date.now() - sealed.at > THREAD_MS ? NONE : sealed);
const savedAs = (turn: Turn) => (turn.kept?.saved ? turn.kept.turnId : null);
const after = (ms: number) => new Promise<null>((resolve) => { setTimeout(resolve, ms, null); });

/** An offline latch with an empty bundle must read as "can't reach it", never as "no such project". */
async function reachableProvider() {
  const provider = getFg1DataProvider();
  const index = provider.isOffline ? await provider.retryOnline() : await provider.getIndex();
  if (index.data.rows.length === 0) throw new Error("The project index is empty.");
  return provider;
}

/**
 * The whole conversation, held in memory. Nothing here is written to storage. Signed out, closing or reloading the
 * tab ends it. Signed in, the server saves each answer as it finishes, and a saved chat is put back with `openChat`.
 */
export function useAskThread(options: {
  initial?: { projectId: string; result: ServerGradeResult };
  /** Called with each project that opens, so the address bar can follow it. */
  onProject: (projectId: string) => void;
  /** Typed questions go to the answering service. Off: plain rules decide what a message means. */
  live?: boolean;
  /** The confirmed account's chats, or null for nobody. It may wait a moment for the sign-in service to answer. */
  chats: () => Promise<ChatStore | null>;
}) {
  const { initial, onProject, live = false, chats } = options;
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
  const token = useRef<Sealed>(NONE);
  const tokenBefore = useRef(new Map<number, Sealed>());
  /** Of the answers under way, the one asked for last decides how the conversation goes on. */
  const presses = useRef(0);
  const keepToken = useCallback((press: number, thread: string | null) => { if (thread && press >= token.current.press) token.current = { thread, at: Date.now(), press }; }, []);
  /** The saved chat on screen, once there is one. */
  const [chatId, setChat] = useState<string | null>(null);
  const chat = useRef<string | null>(null);
  const setChatId = useCallback((id: string | null) => { chat.current = id; setChat(id); }, []);
  /** Goes up when the conversation is replaced, so that what was under way for the last one says nothing about this one. */
  const talk = useRef(0);
  /** The ready-made answer that is being noted in the account, while the chat has no thread yet. */
  const noting = useRef<Promise<unknown> | null>(null);
  /** A shared link shows a project nobody asked for here. It belongs to the chat once something is asked after it. */
  const opening = useRef(initial && "payload" in initial.result && initial.result.payload ? initial.projectId : null);
  const running = useRef<{ id: number; line: AbortController } | null>(null);
  const offUntil = useRef(0);
  /** Turns whose request was stopped or cleared. A late response for them is dropped. */
  const cancelled = useRef(new Set<number>());
  const latest = useRef(1);
  /** Turns whose grade has been counted as viewed. The page itself counts a shared link that opens with its grade. */
  const viewed = useRef(new Set<number>(initial?.result.kind === "graded" ? [1] : []));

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

  /** What the account said about one answer, put beside it. */
  const setSaved = useCallback((id: number, saved: KeptAnswer | null, store: ChatStore) => {
    if (!saved) return;
    if (saved.saved) setChatId(saved.chatId);
    setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, kept: saved } : turn)));
    if (saved.saved) void store.refresh();
    else if (saved.reason === "late") setTimeout(() => void store.refresh(), LATE_MS);
  }, [setChatId]);

  /**
   * Tell the account which ready-made answer was shown: its name only, never its words. Nothing on screen waits for it.
   * One at a time, so the first starts the chat and the next ones join it. `shown` says whether there was an answer.
   */
  const noteReady = useCallback((id: number, key: ReadyKey, projectId: string, shown: Promise<boolean> | true = true) => {
    if (!live) return;
    const press = ++presses.current;
    const mine = talk.current;
    const before = noting.current;
    const run = (async () => {
      const [store, there] = await Promise.all([chats(), shown, before]);
      if (!there || !store || store.get().status === "missing" || mine !== talk.current) return;
      const { thread } = lasting(token.current, chat.current);
      const answer = await store.ready({ id: crypto.randomUUID(), projectId, key, lang: tagOf(words), thread, chatId: thread ? null : chat.current });
      if (mine !== talk.current) return;
      if (answer.ok) {
        keepToken(press, answer.value.thread);
        setSaved(id, answer.value.kept, store);
      } else if (!answer.gone && store.get().saving) setSaved(id, { saved: false, reason: "failed" }, store);
    })().catch(() => {});
    noting.current = run;
    void run.then(() => { if (noting.current === run) noting.current = null; });
  }, [chats, keepToken, live, setSaved, words]);
  const noteOpening = useCallback(() => {
    const first = opening.current;
    opening.current = null;
    if (first) noteReady(1, "open", first);
  }, [noteReady]);

  const loadProject = useCallback(async (id: number, projectId: string, name: string, asked = true) => {
    let shown: (there: boolean) => void = () => {};
    const there = new Promise<boolean>((resolve) => { shown = resolve; });
    // Someone opened it here. A shared link that is read once more was not asked for, and an old answer is in the account already.
    if (asked) { noteOpening(); noteReady(id, "open", projectId, there); }
    const base = { type: "project" as const, projectId, name, payload: null, showSteps: asked };
    setReply(id, { ...base, stage: "loading" });
    setOpenId(id);
    try {
      await reachableProvider();
      const response = await readGrade(projectId);
      shown(!cancelled.current.has(id));
      if (cancelled.current.has(id)) return;
      if (initial && id === 1 && !asked) opening.current = projectId;
      if (response.offline) trackEvent("offline_mode", { project_id: projectId });
      const { status, payload } = response;
      if (latest.current === id) setFocus(refFrom(payload));
      const loaded = { ...base, name: payload.project.name || name, payload, source: response.source };
      if (status === "graded" && asked) setReply(id, { ...loaded, stage: "grading" });
      else {
        // Nobody pressed a project for this one, so there is nothing to play.
        setReply(id, { ...loaded, stage: status === "graded" ? "graded" : "not_graded" });
        viewed.current.add(id);
        trackEvent("grade_viewed", { project_id: projectId });
      }
      if (latest.current === id) onProject(projectId);
      trackPageView({ project_id: projectId });
    } catch (error) {
      shown(false);
      if (error instanceof PublicApiError && error.kind === "not_found") {
        setReply(id, { ...base, stage: error.options.retryable ? "suppressed" : "uncovered" });
      } else setReply(id, { ...base, stage: "failed" });
    }
  }, [initial, noteOpening, noteReady, onProject, setReply]);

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
    noteOpening();
    noteReady(addTurn(words.questions[question], { type: "answer", question, payload: storedPayload(payload) }), question, payload.project.project_id);
  }, [addTurn, noteOpening, noteReady, words]);

  /** The rules used when no answering service is there: a suggested question, a name to look up, or a pointer. */
  const sendPlain = (id: number, text: string, ask?: AgentAsk) => {
    const intent = readIntent(text, words);
    if (ask && intent.kind === "question") {
      // The service is off. The question stays an open one, with the nearest stored answer under it.
      setReply(id, { ...starting(ask), phase: "failed", failure: { kind: "off", retryAfterS: null } });
      return;
    }
    if (intent.kind === "suggested" && subject) {
      setReply(id, { type: "answer", question: intent.question, payload: storedPayload(subject) });
      noteOpening();
      noteReady(id, intent.question, subject.project.project_id);
    }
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

  /** `replaces` is the saved answer whose place this one takes. `again` is the same question tried once more, which is not a new one. */
  const runAgent = async (id: number, ask: AgentAsk, replaces: string | null = null, again = false) => {
    const line = new AbortController();
    const press = ++presses.current;
    let asked = false, ended = false;
    running.current = { id, line };
    cancelled.current.delete(id);
    const who = chats().catch(() => null);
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
      const store = await who;
      if (running.current?.line !== line) return;
      let before = tokenBefore.current.get(id) ?? NONE;
      if (store && !before.thread && !replaces) {
        noteOpening();
        if (noting.current) await Promise.race([noting.current, after(JOIN_MS)]);
        if (running.current?.line !== line) return;
        before = token.current;
      }
      let { thread } = lasting(before, chat.current);
      if (store && chat.current && !thread) {
        const resumed = await store.resume(chat.current, replaces);
        if (running.current?.line !== line) return;
        // Deleted on another device: the question still gets its answer, in a new chat.
        if (!resumed.ok && resumed.gone) setChatId(null);
        else if (!resumed.ok) throw new AgentError("network");
        else before = { thread: resumed.value, at: Date.now(), press };
        thread = before.thread;
        token.current = before;
      }
      tokenBefore.current.set(id, before);
      const session = await store?.token() ?? null;
      if (running.current?.line !== line) return;
      asked = true;
      if (!again) trackEvent(ask.mode === "check_claims" ? "claim_checked" : "question_asked", { project_id: ask.project?.id, tag: ask.effort });
      const done = await askAgent({
        token: session, replaces: chat.current && replaces,
        // Someone who writes in Gujarati is answered in it, whatever language the screen is in. A pasted message is not theirs.
        lang: ask.mode === "ask" && isGujarati(ask.message) ? "gu" : tagOf(words),
        visitor: currentPass(),
        message: ask.message, projectId: ask.project?.id ?? null, thread, need: ask.need, mode: ask.mode, effort: ask.effort,
        quote: ask.quote && { text: ask.quote.text, about: ask.quote.about, projectId: ask.quote.projectId },
      }, { signal: line.signal, words, onEvent: (event) => (event.type === "pass" ? keepPass(event.pass, event.until) : patchAgent(id, line, (reply) => withEvent(reply, event))) });
      ended = true;
      // Kept even when nobody waits for this answer any more: the question was used.
      keepAllowance(done.visitor, done.allowance, done.visitorUntil);
      if (done.high) keepMonth(done.high);
      // This page still offered a level that is switched off.
      if (done.level?.off) void switches.refresh(0);
      if (running.current?.line !== line) return;
      keepToken(press, done.thread);
      if (store) setSaved(id, done.kept, store);
      patchAgent(id, line, (reply) => ({ ...reply, phase: "done", outcome: done.outcome, notice: done.notice, allowance: done.allowance, limited: done.limited, level: done.level, unread: done.unread }));
      const about = done.projectId;
      if (about && about !== ask.project?.id) {
        const index = await getFg1DataProvider().getIndex().catch(() => null);
        const row = index?.data.rows.find((item) => item.id === about);
        if (row && latest.current === id) setFocus({ id: row.id, name: row.n, builder: row.b, area: row.a ?? row.d });
      }
    } catch (error) {
      if (running.current?.line !== line) return;
      const failure = error instanceof AgentError ? { kind: error.kind, retryAfterS: error.retryAfterS } : { kind: "network" as const, retryAfterS: null };
      if (failure.kind === "off") {
        offUntil.current = Date.now() + OFF_MS;
        void switches.refresh(0);
      }
      patchAgent(id, line, (reply) => ({ ...reply, phase: "failed", failure }));
      if (failure.kind === "off" && ask.mode === "ask" && !ask.quote) sendPlain(id, ask.message, ask);
    } finally {
      // Stopped or broken off: whether it counted is known only to the service.
      if (!ended && asked) setTimeout(() => void usage.refresh(0), SETTLES_MS);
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
    token.current = tokenBefore.current.get(id) ?? NONE;
    const ask = { ...turn.reply.ask, message: text, quote, effort };
    setTurns((current) => current.map((item) => (item.id === id ? { ...item, said: text, kept: null } : item)));
    void runAgent(id, ask, savedAs(turn));
  };

  /** Run a failed or stopped request again, in place. */
  const retry = (turn: Turn) => {
    cancelled.current.delete(turn.id);
    const { reply } = turn;
    if (reply.type === "agent") {
      halt();
      if (turn.id === latest.current) token.current = tokenBefore.current.get(turn.id) ?? NONE;
      setTurns((current) => current.map((item) => (item.id === turn.id ? { ...item, kept: null } : item)));
      void runAgent(turn.id, reply.ask, savedAs(turn), true);
    } else if (reply.type === "project") void loadProject(turn.id, reply.projectId, reply.name, !turn.old && !(initial && turn.id === 1));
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

  const gradingDone = (id: number, payload: GradePayload) => {
    setTurns((current) => current.map((turn) =>
      turn.id === id && turn.reply.type === "project" && turn.reply.stage === "grading"
        ? { ...turn, reply: { ...turn.reply, stage: "graded" } }
        : turn));
    // Opening the same card again is not another grade viewed, and neither is one from a saved chat.
    if (viewed.current.has(id) || kept.find((turn) => turn.id === id)?.old) return;
    viewed.current.add(id);
    trackEvent("grade_viewed", { project_id: payload.project.project_id });
  };

  /** Someone pressed a project that is already in this chat. Its steps play again, as on every press. */
  const reopen = (id: number) => {
    setTurns((current) => current.map((turn) =>
      turn.id === id && turn.reply.type === "project"
        ? { ...turn, reply: { ...turn.reply, showSteps: true, replay: (turn.reply.replay ?? 0) + 1, stage: turn.reply.stage === "graded" ? "grading" : turn.reply.stage } }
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

  /** What was under way for the conversation on screen has nothing more to say. */
  const clear = () => {
    halt();
    talk.current += 1;
    token.current = NONE;
    tokenBefore.current.clear();
    noting.current = null;
    opening.current = null;
    turns.forEach((turn) => cancelled.current.add(turn.id));
  };
  const reset = () => {
    clear();
    setChatId(null);
    setFocus(null);
    setTurns([]);
    setOpenId(null);
  };

  /** Put a saved chat on screen, in place of what is there. `grades` are the records its ready-made answers need. */
  const openChat = ({ row, turns: saved }: OldChat, grades: ReadonlyMap<string, GradePayload>) => {
    clear();
    const back = saved.map((turn): StoredTurn => ({ id: nextId.current++, ...fromAccount(turn, grades, words) }));
    const end = back.at(-1);
    const about = saved.at(-1)?.projects.at(-1);
    latest.current = end?.id ?? 0;
    setChatId(row.id);
    setTurns(back);
    setOpenId(end?.reply.type === "project" ? end.id : null);
    setFocus(about?.name && about.available ? { id: about.id, name: about.name, builder: null, area: null } : null);
  };

  return { chatId, openChat, turns, openId, subject, busy, focus, setFocus, send, look, checkClaims, revise, refresh, openProject, ask, retry, stop, gradingDone, reopen, settle, reset, loadProject };
}
