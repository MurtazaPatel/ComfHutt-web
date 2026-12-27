/**
 * The first-time guide on the chat's first screen (components/ask/tour).
 *
 * It opens by itself once on a device, and afterwards only when someone asks for it. One mark is stored, and it says
 * nothing about the person: only that the guide was shown.
 */
const KEY = "crux-tour";
/** Storage can be blocked. The guide then stays quiet for as long as the page is open. */
let shown = false;

export function tourSeen(): boolean {
  if (shown) return true;
  try {
    return window.localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

export function markTourSeen(): void {
  shown = true;
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    // Kept in memory above.
  }
}

/** For tests: as a device that has never been here. */
export function forgetTour(): void {
  shown = false;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored.
  }
}

export type TourStep = "welcome" | "pick" | "reading" | "grade" | "why" | "source" | "yours";
/** Where the chat itself is, whoever moved it: a tap in the guide, the browser's Back button or a slow answer. */
export type TourPlace = "home" | "reading" | "failed" | "grade" | "answer" | "other" | "away";

/** The steps with a number. The greeting and the wait are not counted. */
export const TOUR_STEPS: readonly TourStep[] = ["pick", "grade", "why", "source", "yours"];
const ORDER: readonly TourStep[] = ["welcome", "pick", "reading", "grade", "why", "source", "yours"];
export const goesBack = (from: TourStep, to: TourStep): boolean => ORDER.indexOf(to) < ORDER.indexOf(from);

/**
 * The step that fits where the chat is now. The chat leads and the guide follows, so the two can never disagree.
 * Null when they have gone somewhere the guide has nothing to say about: it then leaves without a word.
 */
export function stepFor(step: TourStep, place: TourPlace, lettered: boolean): TourStep | null {
  switch (place) {
    case "home": return step === "welcome" || step === "yours" ? step : "pick";
    case "reading": return "reading";
    // The chat explains the failure and offers to try again. If that works, the guide carries on.
    case "failed": return step === "reading" ? step : null;
    // Without a letter there is no letter to point at.
    case "grade": return step === "grade" || step === "why" ? step : lettered ? "grade" : "why";
    case "answer": return step === "grade" ? step : "source";
    default: return null;
  }
}
