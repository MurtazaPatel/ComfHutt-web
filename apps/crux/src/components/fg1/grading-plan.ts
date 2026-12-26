import type { CheckCode, GradingStep } from "../../lib/fg1/types";
import { CHECK_ORDER } from "./format";

/**
 * The lit building, worked out before it moves. Seven floors stand for the seven checks and the pillars below them
 * for the GujRERA records. A seven-row letter then needs exactly these seven floors.
 */
export const FLOORS = 7;
export const COLUMNS = 11;

/** Milliseconds. */
export const ENTER = 350;
const PER_STEP = 700;
const LONGEST = 3600;
const BREATH = 250;
/** From the first window of the letter until the letter has been seen. */
const LETTER = 1250;
/** The building goes and the card is there. */
export const LEAVE = 750;

export interface Lit {
  /** 0 is the ground, 1 to 7 the floors. */
  row: number;
  /** Which part of the row, in columns. Checks with several steps share their floor between them. */
  from: number;
  to: number;
  status: GradingStep["status"];
  at: number;
}

export interface GradingPlan {
  lit: Lit[];
  /** Parking bays on the ground: one for each step about the records, and never fewer than four. */
  bays: number;
  letterAt: number;
  doneAt: number;
}

export function planGrading(steps: GradingStep[]): GradingPlan {
  // Checks take their floors in the order they are read, so the light mostly climbs. A check nobody read stays dark.
  const read = steps.flatMap(({ check_id }) => (check_id === "records" ? [] : [check_id]));
  const floors = [...new Set<CheckCode>([...read, ...CHECK_ORDER])];
  const rowOf = (step: GradingStep) => (step.check_id === "records" ? 0 : floors.indexOf(step.check_id) + 1);
  const bays = Math.max(4, steps.filter((step) => rowOf(step) === 0).length);

  // A long finding stays longer, and one that needs attention longest. An even beat would feel like a machine.
  const weights = steps.map(({ label, finding, status }) => (1 + Math.min(label.length + finding.length, 110) / 110) * (status === "ok" ? 1 : 1.7));
  const all = weights.reduce((sum, weight) => sum + weight, 0);
  const reading = Math.min(steps.length * PER_STEP, LONGEST);

  let at = ENTER;
  const lit = steps.map((step, index) => {
    const row = rowOf(step);
    const mates = steps.filter((other) => rowOf(other) === row);
    const place = mates.indexOf(step);
    const width = row === 0 ? bays : COLUMNS;
    const part = { row, from: Math.round((place * width) / mates.length), to: Math.round(((place + 1) * width) / mates.length), status: step.status, at };
    at += (weights[index]! / all) * reading;
    return part;
  });
  return { lit, bays, letterAt: at + BREATH, doneAt: at + BREATH + LETTER };
}

/** Rows from the top floor down. */
const GLYPHS: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  "+": ["...", "...", ".#.", "###", ".#.", "...", "..."],
};

/** Which windows stay lit on each floor, from the ground up, and where the letter stands. Null when there is no letter. */
export function letterWindows(letter: string | null): { rows: number[][]; left: number; width: number } | null {
  const glyphs = letter ? [...letter].map((sign) => GLYPHS[sign]) : [];
  if (glyphs.length === 0 || glyphs.some((glyph) => !glyph)) return null;
  const lines = Array.from({ length: FLOORS }, (_, row) => glyphs.map((glyph) => glyph![row]).join("."));
  const width = lines[0]!.length;
  if (width > COLUMNS) return null;
  const left = Math.floor((COLUMNS - width) / 2);
  return { left, width, rows: lines.map((line) => [...line].flatMap((sign, column) => (sign === "#" ? [left + column] : []))).reverse() };
}
