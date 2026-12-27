import { useEffect, useLayoutEffect } from "react";
import { inTurn, LAUNCH_PROJECTS, SUGGESTED } from "@/config/launch-projects";
import { topAreas } from "@/lib/ask/intent";
import type { Words } from "@/lib/ask/words/en";
import { getVisibleChips, type ShowcaseChipId } from "@/lib/fg1/search";
import type { PublicIndexRow } from "@/lib/fg1/types";
import { failureText } from "./AgentAnswer";
import { outcome } from "./ReplyView";
import type { Turn } from "./useAskThread";
import { prefersReducedMotion } from "./useThreadScroll";

const CHIP_WORDS: Record<ShowcaseChipId, keyof Words["home"]["chips"]> = {
  top_grade: "topGrade",
  behind_schedule: "behindSchedule",
  good_price: "goodPrice",
  near_metro: "nearMetro",
};
export const CHIP =
  "inline-flex min-h-11 shrink-0 touch-manipulation items-center rounded-full border border-crux-border bg-white px-4 text-[14px] text-crux-text-primary transition-[background-color,border-color,transform] duration-150 hover:border-crux-green-mid hover:bg-crux-green-tint focus-visible:rounded-full active:scale-[0.98] active:bg-crux-green-tint motion-reduce:transition-none";

export const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** One of three: a project under its short name, a kind of project, or an area. */
export type Chip = { label: string; row: Pick<PublicIndexRow, "id" | "n"> } | { showcase: ShowcaseChipId } | { area: string };
export const chipText = (chip: Chip, t: Words) => ("row" in chip ? chip.label : "area" in chip ? chip.area : t.home.chips[CHIP_WORDS[chip.showcase]]);
export type Notice = { text: string; action?: { label: string; run: () => void } };

/** How long the notice after Save waits for the account before it says "on this device". */
export const ANSWER_MS = 800;
export const LEAVE_MS = 5000;
export const NOTICE_MS = 9000;

/** Folded or not, for as long as the tab is open. Not stored, so a page never opens and then shifts. */
let sidebarOpen = true;
export const rememberedSidebar = () => sidebarOpen;
export const rememberSidebar = (open: boolean) => {
  sidebarOpen = open;
};

/** The launch projects whose turn it is. */
export const projectChips = (projects: { label: string; row: Pick<PublicIndexRow, "id" | "n"> }[], day: number): Chip[] => inTurn(projects, day).slice(0, SUGGESTED);

/** The launch projects first, then ways in that the index can really answer. Names only, never a grade. */
export function homeChips(rows: PublicIndexRow[], day: number): Chip[] {
  const launch = LAUNCH_PROJECTS.flatMap(({ id, label }) => {
    const row = rows.find((item) => item.id === id);
    return row ? [{ label, row }] : [];
  });
  const showcase = getVisibleChips(rows).map(({ id }) => ({ showcase: id }));
  const areas = topAreas(rows, 4).map((area) => ({ area }));
  return [...projectChips(launch, day), ...showcase.slice(0, 2), ...areas].slice(0, SUGGESTED);
}

export function glide(element: HTMLElement | null, from: number | null) {
  if (!element || from === null || prefersReducedMotion()) return;
  const distance = from - element.getBoundingClientRect().top;
  if (Math.abs(distance) < 2) return;
  element.animate?.(
    [{ transform: `translateY(${distance}px)` }, { transform: "translateY(0)" }],
    { duration: 250, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
  );
}

/** What a screen reader hears when a reply lands. One line, not the whole card. */
export function announcement(turn: Turn | undefined, t: Words): string {
  if (!turn) return "";
  if (turn.old) return t.chats.opened;
  const { reply } = turn;
  switch (reply.type) {
    case "project":
      if (reply.stage === "loading") return t.announce.finding({ project: reply.name });
      if (reply.stage === "grading") return t.announce.reading({ project: reply.name });
      return t.announce.result({ project: reply.name, result: outcome(reply, t) });
    case "searching": return t.announce.searching;
    case "choose": return t.announce.choose({ count: reply.rows.length });
    case "no_match": return t.announce.noMatch({ query: reply.query });
    case "unreachable": return t.announce.unreachable;
    case "stopped": return t.announce.stopped;
    case "pointer": return t.announce.pointer;
    case "held": return "";
    case "agent":
      if (reply.phase === "working") return reply.statements.length + reply.claims.length > 0 && !reply.stepIsNews ? "" : reply.steps.at(-1) ?? t.answer.asking;
      if (reply.phase === "stopped") return t.announce.stopped;
      return reply.failure ? failureText(t, reply.failure.kind, reply.failure.retryAfterS, reply.statements.length > 0) : reply.notice ?? t.announce.finished;
    case "answer": return t.announce.points({ lead: reply.answer.lead.text, count: reply.answer.points.length });
  }
}

export const last = (turns: Turn[]): Turn | undefined => turns.at(-1);
export const coarse = () => window.matchMedia("(pointer: coarse)").matches;
