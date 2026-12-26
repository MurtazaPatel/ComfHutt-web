"use client";

import { ArrowUp } from "lucide-react";
import { useInView } from "framer-motion";
import { useSyncExternalStore, type RefObject } from "react";

/**
 * The one invented project behind every option, so their numbers agree. "Namuna" is Gujarati for "sample".
 * 2 blocks x 8 floors x 4 flats = 64. Block B from floor 3 up waits: 6 floors x 4 = 24.
 */
export const EXAMPLE = {
  name: "Namuna Heights",
  blocks: ["A", "B"],
  floors: 8,
  flatsPerFloor: 4,
  flats: 64,
  waitingFlats: 24,
  waitsFromFloor: 3,
  offered: "B-704",
} as const;

const noopSubscribe = () => () => {};

/**
 *   static: server render and no scripts, the finished picture.
 *   armed:  scripts are there but nobody has seen it yet, the first frame waits.
 *   play:   seen, it runs once and stays.
 * Reduced motion is answered in each stylesheet, where every phase is the finished picture.
 */
export function useExamplePhase(ref: RefObject<HTMLElement | null>, amount = 0.45): "static" | "armed" | "play" {
  const seen = useInView(ref, { once: true, amount });
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!hydrated) return "static";
  return seen ? "play" : "armed";
}

/** Said beside the picture itself, so that a cut-out of it still carries the word. */
export function ExampleTag({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-block shrink-0 rounded-full bg-crux-ink px-2.5 py-1 text-[12px] font-medium leading-4 text-crux-ink-text ${className}`}>
      Example
    </span>
  );
}

/** What the project got as a whole, that it does not exist, and the way back to the box. */
export function ExampleFoot({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[13px] leading-5 text-crux-text-secondary ${className}`}>
      <p>
        {EXAMPLE.name} is invented. Grade B+, 7 of 7 checks scored.
      </p>
      <a
        href="#search"
        onClick={(event) => {
          const box = document.querySelector<HTMLTextAreaElement>("#search textarea");
          if (!box) return;
          event.preventDefault();
          box.focus({ preventScroll: true });
          const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
        }}
        className="inline-flex min-h-11 touch-manipulation items-center gap-1.5 text-[14px] font-semibold text-crux-green-dark underline-offset-4 hover:underline"
      >
        Check your project
        <ArrowUp aria-hidden className="h-4 w-4" />
      </a>
    </div>
  );
}
