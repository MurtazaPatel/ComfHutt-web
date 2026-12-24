import type { BuyerNeed, GradePayload, StartingPoint } from "@/lib/fg1/types";
import { visitChoice } from "./choice";

/** Where to start on a project. The points come from the stored payload; this only puts them in an order. */
export const NEEDS: { need: BuyerNeed; label: string }[] = [
  { need: "living", label: "Living there" },
  { need: "renting", label: "Renting it out" },
  { need: "investing", label: "Investing" },
  { need: "booking_soon", label: "About to book" },
];

/** Said in words, so nobody has to read a colour. */
export const TONE_WORDS: Record<StartingPoint["tone"], string> = { look_closer: "Worth a closer look", reassuring: "Reassuring" };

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
  point: StartingPoint;
}

/** For the chat home: the strongest point of each graded project, one each, so no project fills the row. */
export function homeStarts(payloads: readonly GradePayload[], limit = SHOWN): HomeStart[] {
  return payloads.flatMap((payload) => {
    const point = payload.display_mode === "not_graded" ? undefined : payload.starting_points?.[0];
    return point ? [{ projectId: payload.project.project_id, projectName: payload.project.name, point }] : [];
  }).sort((a, b) => b.point.strength - a.point.strength).slice(0, limit);
}

/** Who the reader said they are. */
export const needChoice = visitChoice<BuyerNeed>("crux-need", NEEDS.map((item) => item.need));

/** What was seen, as one leading sentence and the rest. A stop inside a figure ("3.00 m") is not the end of a sentence. */
export function leadAndRest(saw: string): [string, string] {
  const end = /[.!?]\s+(?=\p{Lu})/u.exec(saw);
  return end ? [saw.slice(0, end.index + 1), saw.slice(end.index + end[0].length)] : [saw, ""];
}
