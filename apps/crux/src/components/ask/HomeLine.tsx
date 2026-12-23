"use client";

import { useSyncExternalStore } from "react";

/** The line above the box. A different one greets each page load, as in other chat apps. */
export const HOME_LINES = [
  "Which property are you checking?",
  "Which home is on your mind?",
  "Found a flat you like?",
  "Check it before you book it.",
  "Which project caught your eye?",
  "What does the record say?",
  "Planning a site visit?",
  "Got a project name?",
  "Who is building your home?",
  "Let’s read the records first.",
] as const;

const LAST = "crux-home-line";

/** Any line but the ones to avoid. */
export function nextHomeLine(avoid: readonly (string | null)[], random = Math.random()): string {
  const lines = HOME_LINES.filter((line) => !avoid.includes(line));
  return lines[Math.floor(random * lines.length)];
}

let shown: string | null = null;
/** The line of the page load before this one; undefined until it has been read. */
let before: string | null | undefined;

function subscribe(changed: () => void) {
  try {
    if (before === undefined) before = sessionStorage.getItem(LAST);
  } catch {
    before = null; // Storage can be blocked; then a line may repeat after a refresh.
  }
  shown = nextHomeLine([before, shown]);
  try {
    sessionStorage.setItem(LAST, shown);
  } catch {
    // As above.
  }
  changed();
  return () => {};
}

/**
 * The page is served from a cache, so the server cannot pick. It sends the first line unseen, holding
 * the space, and the browser shows its own pick: no line is seen to change.
 */
export function HomeLine() {
  const line = useSyncExternalStore(subscribe, () => shown, () => null);
  return (
    <h1
      key={line}
      className={`t-voice text-center text-crux-ink ${line ? "anim-rise" : "opacity-0"}`}
      style={{ fontSize: "clamp(34px, 6vw, 52px)", lineHeight: 1.08 }}
    >
      {line ?? HOME_LINES[0]}
    </h1>
  );
}
