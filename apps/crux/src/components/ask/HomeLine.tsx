"use client";

import { useSyncExternalStore } from "react";
import { useWords } from "@/lib/ask/words";

const LAST = "crux-home-line";
/** Every language has this many, so a line keeps its place when the language changes. */
export const HOME_LINES = 10;

/** A place in the list of lines: any but the ones to avoid. */
export function nextHomeLine(avoid: readonly (number | null)[], count: number, random = Math.random()): number {
  const places = Array.from({ length: count }, (_, place) => place).filter((place) => !avoid.includes(place));
  return places[Math.floor(random * places.length)] ?? 0;
}

let shown: number | null = null;
/** The line of the page load before this one; undefined until it has been read. */
let before: number | null | undefined;

function subscribe(changed: () => void) {
  try {
    if (before === undefined) before = Number.parseInt(sessionStorage.getItem(LAST) ?? "", 10);
  } catch {
    before = null; // Storage can be blocked; then a line may repeat after a refresh.
  }
  shown = nextHomeLine([before ?? null, shown], HOME_LINES);
  try {
    sessionStorage.setItem(LAST, String(shown));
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
  const { lines } = useWords().home;
  const place = useSyncExternalStore(subscribe, () => shown, () => null);
  return (
    <h1
      key={place}
      className={`t-voice text-center text-crux-ink ${place !== null ? "anim-rise" : "opacity-0"}`}
      style={{ fontSize: "clamp(34px, 6vw, 52px)", lineHeight: 1.08 }}
    >
      {lines[(place ?? 0) % lines.length]}
    </h1>
  );
}
