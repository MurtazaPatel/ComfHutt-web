import { formatDate } from "@/components/fg1/format";
import { gradeText, isTrial } from "@/lib/ask/trial";
import { en, type Words } from "@/lib/ask/words/en";
import type { DisplayMode, GradePayload, PublicIndexRow } from "./types";

/**
 * THE ONE PLACE that turns a stored result into words. The list, the project page, the chat, saved, compare
 * and the share picture all read from here, so the same payload can never read two ways on two screens.
 * The chat passes its own language; everything else is in English.
 */
export function resultLabel(projectId: string, mode: DisplayMode, letter: string | null, words: Words = en): string {
  if (mode === "lettered") return letter ? gradeText(projectId, letter, words) : words.result.letterGrade;
  return mode === "scorecard" ? words.result.scorecard : words.result.notGraded;
}

export const payloadResult = (payload: GradePayload, words: Words = en): string =>
  resultLabel(payload.project.project_id, payload.display_mode, payload.grade_letter, words);

/** The same for a narrow column, where "Grade" goes without saying. */
export function shortResult(projectId: string, mode: DisplayMode, letter: string | null, words: Words = en): string {
  if (mode !== "lettered" || !letter) return resultLabel(projectId, mode, letter, words);
  return isTrial(projectId) ? words.result.shortTrial({ letter }) : letter;
}

export const payloadResultShort = (payload: GradePayload, words: Words = en): string =>
  shortResult(payload.project.project_id, payload.display_mode, payload.grade_letter, words);

export const scoredCount = (payload: GradePayload): number => payload.checks.filter((check) => check.state === "scored").length;

/** Two different days, always named apart: when CRUX graded it, and when it last read the records. */
export const gradedOn = (payload: GradePayload, words: Words = en): string => words.result.gradedOn({ date: formatDate(payload.graded_at, words) });
export const recordsRead = (payload: GradePayload, words: Words = en): string => words.result.recordsRead({ date: formatDate(payload.records_checked_at, words) });

/** The same two dates for a row in the list, when the list carries them. */
export function rowDates(row: Pick<PublicIndexRow, "m" | "ga" | "ra">, words: Words = en): string {
  return [row.ga && row.m !== "not_graded" ? words.result.gradedOn({ date: formatDate(row.ga, words) }) : "", row.ra ? words.result.recordsRead({ date: formatDate(row.ra, words) }) : ""].filter(Boolean).join(" · ");
}
