import boothGradesJson from "./booth/grades.json";
import boothIndexJson from "./booth/index.json";
import fixtureJson from "./fixtures/grade-payload-v1.sample.json";
import { applyScorecardRulesToGrade, applyScorecardRulesToIndex, applyScorecardRulesToStats } from "./sunset";
import type { GradePayload, PublicIndex, PublicStats, ShowcaseTag } from "./types";
import { parseGradePayload, parseGradeResponse, parsePublicIndex, type GradeResponse } from "./validation";

export type SnapshotKind = "booth" | "fixture";

export class SnapshotUnavailableError extends Error {
  readonly name = "SnapshotUnavailableError";
  readonly offline = true;

  constructor(
    message: string,
    readonly code: "SNAPSHOT_EMPTY" | "PROJECT_NOT_IN_SNAPSHOT" | "SNAPSHOT_INVALID",
  ) {
    super(message);
  }
}

export interface SnapshotAdapter {
  readonly kind: SnapshotKind;
  getIndex(nowMs?: number): Promise<PublicIndex>;
  getGrade(projectId: string, nowMs?: number): Promise<GradeResponse>;
  getStats(nowMs?: number): Promise<PublicStats>;
}

interface GradeBundle {
  payloads: unknown[];
}

function parseBundle(value: unknown): GradeBundle {
  if (typeof value !== "object" || value === null || !Array.isArray((value as Record<string, unknown>).payloads)) {
    throw new SnapshotUnavailableError("The bundled snapshot is invalid. Please reconnect and try again.", "SNAPSHOT_INVALID");
  }
  return { payloads: (value as Record<string, unknown>).payloads as unknown[] };
}

function statsFromIndex(index: PublicIndex): PublicStats {
  const tags: Record<string, number> = {};
  let lettered = 0;
  let scorecard = 0;
  let notGraded = 0;
  for (const row of index.rows) {
    if (row.m === "lettered") lettered += 1;
    else if (row.m === "scorecard") scorecard += 1;
    else notGraded += 1;
    if (row.m !== "not_graded") {
      for (const tag of row.t) tags[tag] = (tags[tag] ?? 0) + 1;
    }
  }
  return {
    lettered,
    scorecard,
    not_graded: notGraded,
    graded: lettered + scorecard,
    total: index.rows.length,
    tags,
    scorecard_live: index.scorecard_live,
    records_checked_at_max: index.records_checked_at_max,
    generated_at: index.generated_at,
  };
}

export function createSnapshotAdapter(
  indexValue: unknown,
  gradesValue: unknown,
  kind: SnapshotKind = "booth",
): SnapshotAdapter {
  let index: PublicIndex;
  let payloads: GradePayload[];
  try {
    index = parsePublicIndex(indexValue);
    payloads = parseBundle(gradesValue).payloads.map(parseGradePayload);
  } catch {
    throw new SnapshotUnavailableError("The bundled snapshot is invalid. Please reconnect and try again.", "SNAPSHOT_INVALID");
  }
  const grades = new Map(payloads.map((payload) => [payload.project.project_id, payload]));

  return {
    kind,
    async getIndex(nowMs = Date.now()) {
      return applyScorecardRulesToIndex(index, nowMs);
    },
    async getGrade(projectId: string, nowMs = Date.now()) {
      const payload = grades.get(projectId);
      if (!payload) {
        const empty = payloads.length === 0;
        throw new SnapshotUnavailableError(
          empty
            ? "The offline snapshot is empty. Reconnect to look up this project."
            : "This project is not in the offline snapshot. Reconnect to look it up.",
          empty ? "SNAPSHOT_EMPTY" : "PROJECT_NOT_IN_SNAPSHOT",
        );
      }
      const response = parseGradeResponse({
        status: payload.display_mode === "not_graded" ? "not_graded_yet" : "graded",
        display_mode: payload.display_mode,
        reason_code: "not_enough_records",
        payload,
      });
      const currentIndex = applyScorecardRulesToIndex(index, nowMs);
      return applyScorecardRulesToGrade(response, currentIndex.scorecard_live, nowMs);
    },
    async getStats(nowMs = Date.now()) {
      const currentIndex = applyScorecardRulesToIndex(index, nowMs);
      return applyScorecardRulesToStats(statsFromIndex(currentIndex), nowMs);
    },
  };
}

/** Build an index strictly from real fixture payloads; fixture weights are neutral. */
export function createFixtureSnapshotAdapter(): SnapshotAdapter {
  const bundle = parseBundle(fixtureJson);
  let payloads: GradePayload[];
  try {
    payloads = bundle.payloads.map(parseGradePayload);
  } catch {
    throw new SnapshotUnavailableError("The local fixture is invalid.", "SNAPSHOT_INVALID");
  }
  const rows = payloads.map((payload) => ({
    id: payload.project.project_id,
    n: payload.project.name,
    b: payload.project.promoter_name,
    a: payload.project.area,
    d: payload.project.district,
    s: payload.project.gujrera_status,
    g: payload.display_mode === "lettered" ? payload.grade_letter : null,
    m: payload.display_mode,
    t: payload.showcase_tags as ShowcaseTag[],
    w: 0,
  }));
  let recordsCheckedAtMax: string | null = null;
  for (const payload of payloads) {
    if (!recordsCheckedAtMax || payload.records_checked_at > recordsCheckedAtMax) {
      recordsCheckedAtMax = payload.records_checked_at;
    }
  }
  const index: PublicIndex = {
    generated_at: typeof fixtureJson.generated_at === "string" ? fixtureJson.generated_at : "",
    scorecard_live: true,
    records_checked_at_max: recordsCheckedAtMax,
    count: rows.length,
    rows,
  };
  return createSnapshotAdapter(index, { payloads }, "fixture");
}

/** Static imports keep booth mode available when every network request fails. */
export const boothSnapshot = createSnapshotAdapter(boothIndexJson, boothGradesJson, "booth");

/** Real 10-project engine fixture. Used only with NEXT_PUBLIC_CGM21_USE_FIXTURES=1. */
export const fixtureSnapshot = createFixtureSnapshotAdapter();

export function fixturesEnabled(): boolean {
  return process.env.NEXT_PUBLIC_CGM21_USE_FIXTURES === "1";
}
