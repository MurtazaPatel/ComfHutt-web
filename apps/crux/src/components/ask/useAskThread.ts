"use client";

import { useCallback, useRef, useState } from "react";
import { trackEvent, trackPageView } from "@/lib/fg1/analytics";
import { PublicApiError } from "@/lib/fg1/api";
import { getFg1DataProvider, type DataSource } from "@/lib/fg1/provider";
import type { GradePayload, PublicIndexRow } from "@/lib/fg1/types";
import type { ServerGradeResult } from "@/lib/fg1-server";
import { buildAnswer, QUESTIONS, type Answer, type QuestionId } from "@/lib/ask/answers";
import { MAX_CHOICES, readIntent, resolveMatches } from "@/lib/ask/intent";

export type ProjectStage =
  | "loading" | "grading" | "graded" | "not_graded" | "uncovered" | "suppressed" | "failed";

export interface ProjectReply {
  type: "project";
  projectId: string;
  name: string;
  stage: ProjectStage;
  payload: GradePayload | null;
  reason?: string;
  source?: DataSource;
  /** The grading steps play once, when the project is first opened in this tab. */
  showSteps: boolean;
}

export type Reply =
  | ProjectReply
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

type OpenEvent = { name: "search" | "chip_used" | "surprise_me"; tag?: string; queryLength?: number };

const NOT_GRADED = "Not enough checked records yet for a public grade.";

function fromServer(projectId: string, result: ServerGradeResult): ProjectReply {
  const payload = "payload" in result ? result.payload : null;
  const base = { type: "project" as const, projectId, name: payload?.project.name || `Project ${projectId}`, payload, showSteps: false };
  if (result.kind === "graded") return { ...base, stage: "graded" };
  if (result.kind === "suppressed") return { ...base, stage: "suppressed", reason: result.reason };
  if (result.kind === "unavailable") return { ...base, stage: "loading" };
  return { ...base, stage: payload ? "not_graded" : "uncovered", reason: result.reason };
}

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
}) {
  const { initial, onProject } = options;
  const [turns, setTurns] = useState<Turn[]>(() =>
    initial ? [{ id: 1, said: null, reply: fromServer(initial.projectId, initial.result) }] : [],
  );
  /** One project card is open at a time; suggested questions are about that one. */
  const [openId, setOpenId] = useState<number | null>(initial ? 1 : null);
  const nextId = useRef(2);
  /** Turns whose request was stopped or cleared. A late response for them is dropped. */
  const cancelled = useRef(new Set<number>());
  const latest = useRef(1);

  const setReply = useCallback((id: number, reply: Reply) => {
    if (cancelled.current.has(id)) return;
    setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, reply } : turn)));
  }, []);

  const addTurn = useCallback((said: string | null, reply: Reply) => {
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
      const provider = await reachableProvider();
      const response = await provider.getGrade(projectId);
      if (cancelled.current.has(id)) return;
      if (response.offline) trackEvent("offline_mode", { project_id: projectId });
      const { payload, status } = response.data;
      const loaded = { ...base, name: payload.project.name || name, payload, source: response.source };
      if (status === "graded") setReply(id, { ...loaded, stage: "grading" });
      else {
        setReply(id, { ...loaded, stage: "not_graded", reason: payload.not_graded_reason ?? NOT_GRADED });
        trackEvent("grade_viewed", { project_id: projectId });
      }
      if (latest.current === id) onProject(projectId);
      trackPageView({ project_id: projectId });
    } catch (error) {
      if (error instanceof PublicApiError && error.kind === "not_found") {
        // The provider counts this 404 as a failed read, and two failures switch it to offline
        // mode. The service did answer, so clear the count before the next project.
        getFg1DataProvider().reset();
        setReply(id, error.options.retryable
          ? { ...base, stage: "suppressed", reason: "This project is temporarily unavailable while we review its records." }
          : { ...base, stage: "uncovered", reason: "This project is not in our records yet." });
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
    addTurn(QUESTIONS[question], { type: "answer", answer: buildAnswer(question, payload) });
  }, [addTurn]);

  const send = (text: string) => {
    const intent = readIntent(text);
    if (intent.kind === "suggested" && subject) {
      addTurn(text, { type: "answer", answer: buildAnswer(intent.question, subject) });
    } else if (intent.kind === "search") {
      void search(addTurn(text, { type: "searching", query: intent.query }), intent.query);
    } else {
      addTurn(text, { type: "pointer", advice: intent.kind === "question" && intent.advice });
    }
  };

  /** Run a failed or stopped request again, in place. */
  const retry = (turn: Turn) => {
    cancelled.current.delete(turn.id);
    const { reply } = turn;
    if (reply.type === "project") void loadProject(turn.id, reply.projectId, reply.name);
    else if (reply.type === "unreachable") void search(turn.id, reply.query);
    else if (reply.type === "stopped") {
      if ("query" in reply.retry) void search(turn.id, reply.retry.query);
      else void loadProject(turn.id, reply.retry.projectId, reply.retry.name);
    }
  };

  const last = turns.at(-1);
  const busy = last !== undefined && (last.reply.type === "searching" || (last.reply.type === "project" && last.reply.stage === "loading"));

  const stop = () => {
    if (!last || !busy) return;
    const { reply } = last;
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

  /** Leaving the chat: finish any steps still playing, so coming back does not replay them. */
  const settle = useCallback(() => {
    setTurns((current) => current.map((turn) =>
      turn.reply.type === "project" && turn.reply.showSteps && turn.reply.stage !== "loading"
        ? { ...turn, reply: { ...turn.reply, showSteps: false, stage: turn.reply.stage === "grading" ? "graded" : turn.reply.stage } }
        : turn));
  }, []);

  const reset = () => {
    turns.forEach((turn) => cancelled.current.add(turn.id));
    setTurns([]);
    setOpenId(null);
  };

  return { turns, openId, subject, busy, send, openProject, ask, retry, stop, gradingDone, reopen, settle, reset, loadProject };
}
