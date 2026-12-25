import type { BuyerNeed, GradePayload, StartingPoint } from "@/lib/fg1/types";
import { visitChoice } from "./choice";
import { tagOf } from "./language";
import { textsFor, translate } from "./texts";
import type { Words } from "./words/en";

/** Where to start on a project. The points come from the stored payload; this only puts them in an order. */
export const NEEDS: readonly BuyerNeed[] = ["living", "renting", "investing", "booking_soon"];

export const SHOWN = 3;

/** The strongest first. Once the reader says who they are, what suits them comes before the rest. */
export function orderPoints(points: readonly StartingPoint[], need: BuyerNeed | null): StartingPoint[] {
  if (!need) return points.slice(0, SHOWN);
  // Between two equally strong ones, the one written mostly for this reader leads.
  const place = ({ suits }: StartingPoint) => (suits.includes(need) ? suits.indexOf(need) : suits.length + 1);
  return [...points].sort((a, b) =>
    Number(b.suits.includes(need)) - Number(a.suits.includes(need)) || b.strength - a.strength || place(a) - place(b)).slice(0, SHOWN);
}

export interface HomeStart {
  projectId: string;
  projectName: string;
  /** The grade it comes from. */
  gradedAt: string;
  /** As stored. `shownPoint` gives it in the reader's language. */
  point: StartingPoint;
  /** The same point in Gujarati, when the page was made in Gujarati. */
  gu?: StartingPoint;
}

export function shownPoint({ projectId, gradedAt, point, gu }: HomeStart, words: Words): StartingPoint {
  const tag = tagOf(words);
  if (tag === "gu" && gu) return gu;
  const texts = textsFor(projectId, gradedAt, tag);
  return texts ? translate(point, texts) : point;
}

/** For the chat home: the strongest point of each graded project, one each, so no project fills the row. */
export function homeStarts(payloads: readonly GradePayload[], limit = SHOWN): HomeStart[] {
  return payloads.flatMap((payload) => {
    const point = payload.display_mode === "not_graded" ? undefined : payload.starting_points?.[0];
    return point ? [{ projectId: payload.project.project_id, projectName: payload.project.name, gradedAt: payload.graded_at, point }] : [];
  }).sort((a, b) => b.point.strength - a.point.strength).slice(0, limit);
}

/** Who the reader said they are. */
export const needChoice = visitChoice<BuyerNeed>("crux-need", NEEDS);

/** What was seen, as one leading sentence and the rest. A stop inside a figure ("3.00 m") is not the end of a sentence. Gujarati has no capitals. */
export function leadAndRest(saw: string): [string, string] {
  const end = /[.!?।]\s+(?=\p{Lu}|\p{Lo})/u.exec(saw);
  return end ? [saw.slice(0, end.index + 1), saw.slice(end.index + end[0].length)] : [saw, ""];
}
