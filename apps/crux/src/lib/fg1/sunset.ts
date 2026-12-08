import type { GradePayload, PublicIndex, PublicIndexRow, PublicStats } from "./types";
import type { GradeResponse } from "./validation";

/** D-34: inclusive through 13 Dec 2026 23:59:59 IST, off immediately afterwards. */
export const SCORECARD_SUNSET_ISO = "2026-12-13T23:59:59+05:30";
export const SCORECARD_SUNSET_MS = Date.parse(SCORECARD_SUNSET_ISO);
export const SCORECARD_OFF_REASON = "Not enough checked records yet for a letter grade.";

export function isScorecardLive(indexScorecardLive: boolean, nowMs: number = Date.now()): boolean {
  return indexScorecardLive && Number.isFinite(nowMs) && nowMs <= SCORECARD_SUNSET_MS;
}

function sunsetRow(row: PublicIndexRow, scorecardLive: boolean): PublicIndexRow {
  if (row.m !== "scorecard" || scorecardLive) return row;
  return { ...row, m: "not_graded", g: null };
}

/** Apply both server flag and client sunset without changing any score or check. */
export function applyScorecardRulesToIndex(index: PublicIndex, nowMs: number = Date.now()): PublicIndex {
  const scorecardLive = isScorecardLive(index.scorecard_live, nowMs);
  if (scorecardLive) return index;
  return {
    ...index,
    scorecard_live: false,
    rows: index.rows.map((row) => sunsetRow(row, false)),
  };
}

export function applyScorecardRulesToStats(stats: PublicStats, nowMs: number = Date.now()): PublicStats {
  if (isScorecardLive(stats.scorecard_live, nowMs)) return stats;
  return {
    ...stats,
    scorecard: 0,
    not_graded: stats.not_graded + stats.scorecard,
    graded: stats.lettered,
    scorecard_live: false,
  };
}

export function applyScorecardRulesToPayload(
  payload: GradePayload,
  indexScorecardLive = true,
  nowMs: number = Date.now(),
): GradePayload {
  if (payload.display_mode !== "scorecard" || isScorecardLive(indexScorecardLive, nowMs)) return payload;
  return {
    ...payload,
    public_status: "not_graded_yet",
    display_mode: "not_graded",
    grade_letter: null,
    not_graded_reason: payload.not_graded_reason ?? SCORECARD_OFF_REASON,
  };
}

export function applyScorecardRulesToGrade(
  grade: GradeResponse,
  indexScorecardLive = true,
  nowMs: number = Date.now(),
): GradeResponse {
  const payload = applyScorecardRulesToPayload(grade.payload, indexScorecardLive, nowMs);
  if (payload.display_mode !== "not_graded") {
    return { status: "graded", display_mode: payload.display_mode, payload };
  }
  return {
    status: "not_graded",
    display_mode: "not_graded",
    reason_code: grade.status === "not_graded" ? grade.reason_code : "scorecard_sunset",
    payload,
  };
}
