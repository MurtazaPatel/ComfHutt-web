import { CHECK_ORDER, formatDate } from "@/components/fg1/format";
import { gradeText } from "./trial";
import type { CheckCode, GradePayload } from "@/lib/fg1/types";

export const MAX_COMPARE = 3;

export interface CompareCell {
  text: string;
  /** The reason or finding behind it. */
  detail?: string;
  /** False when the record did not allow a score. It is never shown as zero. */
  scored: boolean;
}

export interface CompareRow {
  key: string;
  label: string;
  /** One cell for each project, in the order given. */
  cells: CompareCell[];
}

const CHECK_NAMES: Record<CheckCode, string> = {
  L: "Legal record", D: "Construction and delivery", B: "Builder track record", C: "Paperwork and filings",
  X: "Neighbourhood", P: "Price", Z: "Land potential",
};

export function resultText(payload: GradePayload): string {
  if (payload.display_mode === "lettered" && payload.grade_letter) return gradeText(payload.project.project_id, payload.grade_letter);
  return payload.display_mode === "scorecard" ? "Scorecard" : "Not graded yet";
}

function checkCell(payload: GradePayload, id: CheckCode): CompareCell {
  const check = payload.checks.find((item) => item.check_id === id);
  if (check?.state === "scored" && check.score !== null) {
    return { text: `${Math.round(check.score)} of 100`, detail: check.headline, scored: true };
  }
  return {
    text: "Not scored",
    detail: check?.reason ?? (check?.state === "coming_soon"
      ? "This check is not available yet."
      : "The available records were not enough to assess it."),
    scored: false,
  };
}

/** Projects side by side. It lists what each record says and never ranks them or names a winner. */
export function buildComparison(payloads: GradePayload[]): { result: CompareRow[]; checks: CompareRow[]; dates: CompareRow[] } {
  const row = (key: string, label: string, cell: (payload: GradePayload) => CompareCell): CompareRow => ({ key, label, cells: payloads.map(cell) });
  return {
    result: [
      row("result", "Result", (payload) => ({
        text: resultText(payload),
        detail: payload.display_mode === "not_graded" ? payload.not_graded_reason ?? undefined : undefined,
        scored: payload.display_mode !== "not_graded",
      })),
      row("count", "Checks scored", (payload) => ({ text: `${payload.checks.filter((check) => check.state === "scored").length} of 7`, scored: true })),
    ],
    checks: CHECK_ORDER.map((id) => row(id, payloads.flatMap((payload) => payload.checks.find((check) => check.check_id === id)?.name ?? [])[0] ?? CHECK_NAMES[id], (payload) => checkCell(payload, id))),
    dates: [
      row("completion", "RERA completion date", ({ project }) => ({
        text: project.rera_completion_date ? formatDate(project.rera_completion_date) : "Not in the record",
        scored: Boolean(project.rera_completion_date),
      })),
      row("checked", "Records last checked", (payload) => ({ text: formatDate(payload.records_checked_at), scored: true })),
    ],
  };
}
