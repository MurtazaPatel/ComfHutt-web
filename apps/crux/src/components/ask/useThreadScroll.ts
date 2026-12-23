"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/** Space kept above a turn when it is brought to the top of the thread. */
const TOP_GAP = 16;
const NEAR = 64;

// The server render needs no measuring, and React warns about layout effects there.
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * How the thread moves.
 *
 * - A new turn is brought to the top, so a long grade is read from its letter
 *   down. The last turn is at least one screen tall, which makes room for that
 *   and means a reply landing inside it never shifts the page.
 * - While steps play, the thread follows them only if the reader has not
 *   scrolled away. Scrolling up stops it until they return.
 * - If the newest turn is out of sight below, `away` is true.
 */
export function useThreadScroll({ active, lastId, openId, lastStage }: {
  active: boolean;
  lastId: number | null;
  openId: number | null;
  lastStage: string | null;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const lastTurn = useRef<HTMLLIElement>(null);
  const wasActive = useRef(active);
  const following = useRef(true);
  const previousTop = useRef(0);
  const seenId = useRef<number | null>(lastId);
  const seenOpen = useRef(openId);
  const seenStage = useRef(lastStage);
  const [away, setAway] = useState(false);

  const turnTop = useCallback(() => {
    const box = scroller.current;
    const turn = lastTurn.current;
    if (!box || !turn) return 0;
    return Math.max(0, turn.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - TOP_GAP);
  }, []);

  const goTo = useCallback((top: number, smooth: boolean) => {
    const box = scroller.current;
    if (!box?.scrollTo) return;
    if (!smooth || prefersReducedMotion()) {
      box.scrollTo({ top, behavior: "auto" });
      return;
    }
    // A grade is several screens long. Skip the middle so every move is short.
    const distance = top - box.scrollTop;
    const longest = box.clientHeight * 0.5;
    if (Math.abs(distance) > longest) box.scrollTo({ top: top - Math.sign(distance) * longest, behavior: "auto" });
    box.scrollTo({ top, behavior: "smooth" });
  }, []);

  const jump = useCallback(() => {
    following.current = true;
    goTo(turnTop(), true);
  }, [goTo, turnTop]);

  const measureAway = useCallback(() => {
    const box = scroller.current;
    if (box) setAway(turnTop() > box.scrollTop + box.clientHeight - 48);
  }, [turnTop]);

  const onScroll = useCallback(() => {
    const box = scroller.current;
    if (!box) return;
    if (box.scrollTop < previousTop.current - 2) following.current = false;
    if (box.scrollHeight - box.scrollTop - box.clientHeight < NEAR) following.current = true;
    previousTop.current = box.scrollTop;
    measureAway();
  }, [measureAway]);

  // Coming back from another screen: return to the project that is open, not to the top of the chat.
  useIsoLayoutEffect(() => {
    const returning = active && !wasActive.current;
    wasActive.current = active;
    const box = scroller.current;
    if (!returning || !box || lastId !== seenId.current) return;
    box.style.setProperty("--ask-turn", `${box.clientHeight - TOP_GAP}px`);
    const turn = box.querySelector<HTMLElement>(`[data-turn="${openId ?? lastId}"]`);
    if (turn) goTo(Math.max(0, turn.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - TOP_GAP), false);
  }, [active, goTo, lastId, openId]);

  useIsoLayoutEffect(() => {
    if (lastId === null || lastId === seenId.current) return;
    seenId.current = lastId;
    following.current = true;
    goTo(turnTop(), true);
  }, [goTo, lastId, turnTop]);

  // Opening one project folds the other away, which moves everything below it.
  useIsoLayoutEffect(() => {
    if (openId === seenOpen.current) return;
    seenOpen.current = openId;
    const box = scroller.current;
    if (openId === null || !box) return;
    if (openId === lastId) {
      goTo(turnTop(), false);
      return;
    }
    const turn = box.querySelector<HTMLElement>(`[data-turn="${openId}"]`);
    if (!turn) return;
    goTo(turn.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - TOP_GAP, false);
    // The row that was pressed has been replaced by the card.
    turn.focus({ preventScroll: true });
  }, [goTo, lastId, openId, turnTop]);

  // The steps fold away as the grade arrives. Return to the top of the turn so the letter is in view.
  useIsoLayoutEffect(() => {
    const finished = seenStage.current === "grading" && lastStage === "graded";
    seenStage.current = lastStage;
    if (finished && following.current) goTo(turnTop(), false);
  }, [goTo, lastStage, turnTop]);

  useEffect(() => {
    if (!active) return;
    const box = scroller.current;
    const content = box?.firstElementChild;
    if (!box || !content) return;
    const observer = new ResizeObserver(() => {
      box.style.setProperty("--ask-turn", `${box.clientHeight - TOP_GAP}px`);
      if (seenStage.current === "grading" && following.current) {
        goTo(Math.max(turnTop(), box.scrollHeight - box.clientHeight), true);
      }
      measureAway();
    });
    observer.observe(box);
    observer.observe(content);
    return () => observer.disconnect();
  }, [active, goTo, measureAway, turnTop]);

  return { scroller, lastTurn, onScroll, away, jump };
}
