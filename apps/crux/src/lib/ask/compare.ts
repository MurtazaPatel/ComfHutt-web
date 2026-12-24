import { CHECK_ORDER, formatDate } from "@/components/fg1/format";
import { payloadResult, scoredCount } from "@/lib/fg1/result";
import type { CheckCode, GradePayload } from "@/lib/fg1/types";
import type { Words } from "./words/en";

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

function checkCell(payload: GradePayload, id: CheckCode, words: Words): CompareCell {
  const check = payload.checks.find((item) => item.check_id === id);
  if (check?.state === "scored" && check.score !== null) {
    return { text: words.format.ofHundred({ score: Math.round(check.score) }), detail: check.headline, scored: true };
  }
  return {
    text: words.ready.notScored,
    detail: check?.reason ?? (check?.state === "coming_soon" ? words.ready.checkComing : words.ready.checkTooLittle),
    scored: false,
  };
}

/** Projects side by side. It lists what each record says and never ranks them or names a winner. */
export function buildComparison(payloads: GradePayload[], words: Words): { result: CompareRow[]; checks: CompareRow[]; dates: CompareRow[] } {
  const { rows } = words.kept;
  const row = (key: string, label: string, cell: (payload: GradePayload) => CompareCell): CompareRow => ({ key, label, cells: payloads.map(cell) });
  return {
    result: [
      row("result", rows.result, (payload) => ({
        text: payloadResult(payload, words),
        detail: payload.display_mode === "not_graded" ? payload.not_graded_reason ?? undefined : undefined,
        scored: payload.display_mode !== "not_graded",
      })),
      row("count", rows.count, (payload) => ({ text: rows.countValue({ scored: scoredCount(payload) }), scored: true })),
    ],
    checks: CHECK_ORDER.map((id) => row(id, payloads.flatMap((payload) => payload.checks.find((check) => check.check_id === id)?.name ?? [])[0] ?? words.checks[id], (payload) => checkCell(payload, id, words))),
    dates: [
      row("completion", rows.completion, ({ project }) => ({
        text: project.rera_completion_date ? formatDate(project.rera_completion_date, words) : rows.completionMissing,
        scored: Boolean(project.rera_completion_date),
      })),
      row("graded", rows.graded, (payload) => (payload.display_mode === "not_graded"
        ? { text: words.result.notGraded, scored: false } : { text: formatDate(payload.graded_at, words), scored: true })),
      row("checked", rows.checked, (payload) => ({ text: formatDate(payload.records_checked_at, words), scored: true })),
    ],
  };
}
