"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/** Space kept above a turn when it is brought to the top of the thread. */
const TOP_GAP = 16;
const NEAR = 64;
/** The quickest the page moves by itself, in pixels a millisecond. */
const FASTEST = 1.8;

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
 * - A written answer starts under its question. Once it grows past the box, the page follows its end in one even
 *   motion. Scrolling up at any time stops that; the arrow, or reaching the end again, starts it.
 * - A long answer is read from its beginning: once its first part begins, the page stays where the reader is and the
 *   arrow leads to the end.
 * - If the newest turn, or the end of an answer being read, is out of sight below, `away` is true.
 */
export function useThreadScroll({ active, lastId, openId, lastStage, writing, long }: {
  /** True while an answer is being written into the newest turn. */
  writing: boolean;
  /** The answer being written has parts. It is written faster than anyone reads. */
  long: boolean;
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
  /** The reader asked to stay with the end of the answer. */
  const sticking = useRef(false);
  /** The box shrinks just after a question is sent. Until it has, the question is held at the top. */
  const settling = useRef(0);
  const gliding = useRef(0);
  const isWriting = useRef(writing);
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

  /** How far the end of a written answer is below the fold. Zero for a grade, which is read from the top. */
  const endBelow = useCallback(() => {
    const box = scroller.current;
    const end = lastTurn.current?.querySelector("[data-end]");
    return box && end ? end.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + TOP_GAP : 0;
  }, []);

  /**
   * Keep the end in view. The page covers a part of the distance at a time and never moves faster than an eye can
   * follow, so growing text carries it along and never jerks it. Timed by the clock, so every screen feels the same.
   */
  const follow = useCallback(() => {
    if (gliding.current) return;
    let last = performance.now();
    const step = (now: number) => {
      gliding.current = 0;
      const passed = Math.min(Math.max(now - last, 1), 34);
      last = now;
      const box = scroller.current;
      const left = endBelow();
      if (!box || !sticking.current || left < 1) return;
      const before = box.scrollTop;
      box.scrollTop += prefersReducedMotion() ? left : Math.max(1, Math.min(left * (1 - Math.exp(-passed / 95)), passed * FASTEST));
      if (box.scrollTop > before) gliding.current = requestAnimationFrame(step);
    };
    gliding.current = requestAnimationFrame(step);
  }, [endBelow]);
  useEffect(() => () => cancelAnimationFrame(gliding.current), []);

  const jump = useCallback(() => {
    const box = scroller.current;
    if (!box) return;
    following.current = true;
    if (turnTop() > box.scrollTop + box.clientHeight - 48) goTo(turnTop(), true);
    else {
      sticking.current = true;
      // Skip the middle of a long way, as for every other move.
      const skip = endBelow() - box.clientHeight * 0.5;
      if (skip > 0) box.scrollTop += skip;
      follow();
    }
  }, [endBelow, follow, goTo, turnTop]);

  const measureAway = useCallback(() => {
    const box = scroller.current;
    if (box) setAway(turnTop() > box.scrollTop + box.clientHeight - 48 || (!sticking.current && endBelow() > NEAR));
  }, [endBelow, turnTop]);

  const onScroll = useCallback(() => {
    const box = scroller.current;
    if (!box) return;
    // A line folding away can pull the end of the page up. That is not the reader scrolling.
    const pulledUp = box.scrollHeight - box.scrollTop - box.clientHeight < 2;
    if (box.scrollTop < previousTop.current - 2 && !pulledUp) {
      following.current = false;
      sticking.current = false;
    }
    if (box.scrollHeight - box.scrollTop - box.clientHeight < NEAR) following.current = true;
    // Back at the end of an answer still being written: follow it again.
    if (isWriting.current && box.scrollTop > previousTop.current && Math.abs(endBelow()) < NEAR) sticking.current = true;
    previousTop.current = box.scrollTop;
    measureAway();
  }, [endBelow, measureAway]);

  // Before the effect that greets a new turn, so that one knows whether an answer is being written.
  useIsoLayoutEffect(() => {
    if (writing && !isWriting.current) sticking.current = true;
    isWriting.current = writing;
  }, [writing]);
  useIsoLayoutEffect(() => {
    if (long) sticking.current = false;
  }, [long]);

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
    sticking.current = isWriting.current;
    settling.current = Date.now() + 700;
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
      if (following.current && isWriting.current && Date.now() < settling.current && endBelow() < 0) goTo(turnTop(), true);
      else if (sticking.current && endBelow() > 0) follow();
      measureAway();
    });
    observer.observe(box);
    observer.observe(content);
    return () => observer.disconnect();
  }, [active, endBelow, follow, goTo, measureAway, turnTop]);

  return { scroller, lastTurn, onScroll, away, jump };
}
