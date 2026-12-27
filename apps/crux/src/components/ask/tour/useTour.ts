"use client";

import { useCallback, useEffect, useState } from "react";
import { stepFor, tourSeen, type TourPlace, type TourStep } from "@/lib/ask/tour";
import { coarse } from "../chat-parts";

/** Long enough for the page to stand still, short enough that nobody has started yet. */
const SETTLE_MS = 900;
/** Loaded before the guide opens. On a bad connection it simply does not open, and the chat is as it was. */
export const loadTour = () => import("./AskTour");

/** Which step of the guide is on, if it is on at all. `calm` is true while the first screen is untouched. */
export function useTour({ place, lettered, calm }: { place: TourPlace; lettered: boolean; calm: boolean }) {
  const [step, setStep] = useState<TourStep | null>(null);
  const fits = step && stepFor(step, place, lettered);
  if (fits !== step) setStep(fits);

  useEffect(() => {
    if (!calm || tourSeen()) return;
    let left = false;
    const timer = setTimeout(() => {
      loadTour().then(() => {
        // A box already tapped on a phone, or anything open over the page, means they have begun without it.
        const busy = document.querySelector("dialog[open]") || (coarse() && document.activeElement instanceof HTMLTextAreaElement);
        if (!left && !busy && !tourSeen()) setStep("welcome");
      }).catch(() => {});
    }, SETTLE_MS);
    return () => { left = true; clearTimeout(timer); };
  }, [calm]);

  /** Asked for again. It starts with the first thing to do. */
  const again = useCallback((goHome: () => void) => {
    loadTour().then(() => { goHome(); setStep("pick"); }).catch(() => {});
  }, []);

  return { step: fits, setStep, again };
}
