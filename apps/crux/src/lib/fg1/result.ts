import { formatDate } from "@/components/fg1/format";
import { gradeText } from "@/lib/ask/trial";
import type { DisplayMode, GradePayload, PublicIndexRow } from "./types";

/**
 * THE ONE PLACE that turns a stored result into words. The list, the project page, the chat, saved, compare
 * and the share picture all read from here, so the same payload can never read two ways on two screens.
 */
export function resultLabel(projectId: string, mode: DisplayMode, letter: string | null): string {
  if (mode === "lettered") return letter ? gradeText(projectId, letter) : "Letter grade";
  return mode === "scorecard" ? "Scorecard" : "Not graded yet";
}

export const payloadResult = (payload: GradePayload): string =>
  resultLabel(payload.project.project_id, payload.display_mode, payload.grade_letter);

export const scoredCount = (payload: GradePayload): number => payload.checks.filter((check) => check.state === "scored").length;

/** Two different days, always named apart: when CRUX graded it, and when it last read the records. */
export const gradedOn = (payload: GradePayload): string => `Graded on ${formatDate(payload.graded_at)}`;
export const recordsRead = (payload: GradePayload): string => `Records read ${formatDate(payload.records_checked_at)}`;

/** The same two dates for a row in the list, when the list carries them. */
export function rowDates(row: Pick<PublicIndexRow, "m" | "ga" | "ra">): string {
  return [row.ga && row.m !== "not_graded" ? `Graded on ${formatDate(row.ga)}` : "", row.ra ? `Records read ${formatDate(row.ra)}` : ""].filter(Boolean).join(" · ");
}
