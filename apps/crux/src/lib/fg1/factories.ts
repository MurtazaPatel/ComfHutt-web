/**
 * DEMO ONLY — synthetic factories for unit/component tests. Never import these
 * into production data paths or use them to stand in for a real public grade.
 */
import type {
  CheckCode,
  GradePayload,
  PayloadCheck,
  PublicIndex,
  PublicIndexRow,
  PublicStats,
} from "./types";
import type { GradeResponse } from "./validation";

export const DEMO_ONLY = "DEMO ONLY — synthetic test data" as const;

export function createMockIndexRow(overrides: Partial<PublicIndexRow> = {}): PublicIndexRow {
  return {
    id: "10038",
    n: "DEMO ONLY Sample Project",
    b: "DEMO ONLY Sample Builder",
    a: "Demo Area",
    d: "Demo District",
    s: "Demo status",
    g: "B+",
    m: "lettered",
    t: ["top_grade", "good_price"],
    w: 1,
    ...overrides,
  };
}

const CHECK_NAMES: Record<CheckCode, string> = {
  L: "Legal record",
  D: "Construction and delivery",
  B: "Builder track record",
  C: "Paperwork and filings",
  X: "Neighbourhood",
  P: "Price",
  Z: "Land potential",
};

function demoCheck(checkId: CheckCode): PayloadCheck {
  return {
    check_id: checkId,
    name: CHECK_NAMES[checkId],
    pillar: ["L", "D", "B", "C"].includes(checkId) ? "safety" : "worth",
    state: "scored",
    score: 70,
    headline: DEMO_ONLY,
    reason: null,
    sources: [{ name: DEMO_ONLY, credit: DEMO_ONLY, url: null, as_of: "2026-12-01" }],
    confidence: 0.5,
  };
}

export function createMockGradePayload(overrides: Partial<GradePayload> = {}): GradePayload {
  const base: GradePayload = {
    payload_version: 1,
    contracts_version: "demo-only",
    project: {
      project_id: "10038",
      gujrera_entity_id: 10038,
      rera_registration: "DEMO-ONLY-NOT-A-RERA-NUMBER",
      name: "DEMO ONLY Sample Project",
      promoter_name: "DEMO ONLY Sample Builder",
      project_type: "Demo project",
      gujrera_status: "Demo status",
      district: "Demo District",
      area: "Demo Area",
      rera_completion_date: "2028-01-01",
      total_units: 100,
      lat: null,
      lng: null,
    },
    public_status: "graded",
    display_mode: "lettered",
    grade_letter: "B+",
    facts: {
      rera_source_url: "https://example.invalid/demo-only",
      months_to_rera_date: 12,
      booked_units: 50,
      booked_share: 0.5,
      unit_carpet_sqft: { min: 600, max: 900 },
      price: { per_sqft: 5000, as_of: "2026-12-01", basis: "unbooked" },
    },
    not_graded_reason: null,
    overall: {
      band: "B+",
      score: 70,
      output_level: "provisional",
      summary: DEMO_ONLY,
      confidence: 0.5,
    },
    pillars: {
      safety: { score: 70, checks_scored: 4 },
      worth: { score: 70, checks_scored: 3 },
    },
    checks: (["L", "D", "B", "C", "X", "P", "Z"] as CheckCode[]).map(demoCheck),
    records_checked_at: "2026-12-01T00:00:00.000Z",
    graded_at: "2026-12-02T00:00:00.000Z",
    grading_steps: [
      { check_id: "records", label: DEMO_ONLY, finding: DEMO_ONLY, status: "ok" },
    ],
    showcase_tags: ["top_grade", "good_price"],
    attribution: DEMO_ONLY,
    methodology: { version: "demo-only", hash: "demo-only", grade_id: "demo-only" },
  };
  return {
    ...base,
    ...overrides,
    project: { ...base.project, ...overrides.project },
    overall: { ...base.overall, ...overrides.overall },
    pillars: {
      safety: { ...base.pillars.safety, ...overrides.pillars?.safety },
      worth: { ...base.pillars.worth, ...overrides.pillars?.worth },
    },
    methodology: { ...base.methodology, ...overrides.methodology },
  };
}

export function createMockPublicIndex(
  rows: PublicIndexRow[] = [createMockIndexRow()],
  overrides: Partial<PublicIndex> = {},
): PublicIndex {
  return {
    generated_at: "2026-12-02T00:00:00.000Z",
    scorecard_live: true,
    records_checked_at_max: "2026-12-01T00:00:00.000Z",
    count: rows.length,
    rows,
    ...overrides,
  };
}

export function createMockStats(overrides: Partial<PublicStats> = {}): PublicStats {
  return {
    lettered: 1,
    scorecard: 0,
    not_graded: 0,
    graded: 1,
    total: 1,
    tags: { top_grade: 1, good_price: 1 },
    scorecard_live: true,
    records_checked_at_max: "2026-12-01T00:00:00.000Z",
    generated_at: "2026-12-02T00:00:00.000Z",
    ...overrides,
  };
}

export function createMockGradeResponse(overrides: Partial<GradePayload> = {}): GradeResponse {
  const payload = createMockGradePayload(overrides);
  if (payload.display_mode === "not_graded") {
    return { status: "not_graded", display_mode: "not_graded", reason_code: "demo_only", payload };
  }
  return { status: "graded", display_mode: payload.display_mode, payload };
}
