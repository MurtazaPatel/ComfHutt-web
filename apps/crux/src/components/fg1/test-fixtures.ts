import type {
  CheckCode,
  DisplayMode,
  GradePayload,
  GradingStep,
  PayloadCheck,
} from "../../lib/fg1/types";

const checkNames: Record<CheckCode, string> = {
  L: "Legal",
  D: "Delivery",
  B: "Builder",
  C: "Paperwork",
  X: "Location",
  P: "Price",
  Z: "Land",
};

const codes: CheckCode[] = ["L", "D", "B", "C", "X", "P", "Z"];

export function makeChecks(mode: DisplayMode): PayloadCheck[] {
  return codes.map((check_id, index) => {
    const scored = mode === "lettered" || (mode === "scorecard" && index < 4);
    const comingSoon = check_id === "Z";
    const state = scored ? "scored" : comingSoon ? "coming_soon" : "not_assessed";
    return {
      check_id,
      name: checkNames[check_id],
      pillar: index < 4 ? "safety" : "worth",
      state,
      score: scored ? 82 - index * 4 : null,
      headline: scored
        ? `${checkNames[check_id]} records support this result.`
        : comingSoon
          ? "Land records are coming soon."
          : `${checkNames[check_id]} evidence is not complete yet.`,
      reason: scored
        ? null // as the engine sends it: a scored check carries a reason only when its score needs a caution
        : comingSoon
          ? "The land fields are not in our records yet."
          : "The available records were not enough for a useful assessment.",
      sources: [
        {
          name: check_id === "X" ? "Overture Maps" : "GujRERA public record",
          credit: check_id === "X" ? "Includes Overture Maps data" : "Source: GujRERA public records",
          url: `https://example.com/source-${check_id}`,
          as_of: "2026-12-05",
        },
      ],
      confidence: scored ? 0.8 : 0.2,
    };
  });
}

export function makeGradingSteps(count = 10): GradingStep[] {
  const labels = [
    "Reading GujRERA records",
    "Checking registration details",
    "Reviewing completion timeline",
    "Checking quarterly filings",
    "Reviewing builder history",
    "Checking recorded complaints",
    "Reading unit inventory",
    "Comparing declared prices",
    "Counting nearby essentials",
    "Checking land fields",
    "Reviewing project status",
    "Checking carpet areas",
    "Reviewing source freshness",
    "Preparing the result",
  ];
  return labels.slice(0, count).map((label, index) => ({
    check_id: index === 0 ? "records" : codes[(index - 1) % codes.length],
    label,
    finding: index === 9 ? "Land fields are not present in the stored filing." : `${label}: finding from the stored record.`,
    status: index === 9 ? "missing" : index === 5 ? "warn" : "ok",
  }));
}

export function makeGradePayload(mode: DisplayMode = "lettered"): GradePayload {
  const lettered = mode === "lettered";
  const scorecard = mode === "scorecard";
  return {
    payload_version: 1,
    contracts_version: "2.1.4",
    project: {
      project_id: "10038",
      gujrera_entity_id: 10038,
      rera_registration: "PR/GJ/AHMEDABAD/AHMEDABAD CITY/AUDA/RAA00000/010101",
      name: "Example Residency",
      promoter_name: "Example Builders LLP",
      project_type: "Residential",
      gujrera_status: "Under construction",
      district: "Ahmedabad",
      area: "Shela",
      rera_completion_date: "2027-12-31",
      total_units: 120,
      lat: 23.01,
      lng: 72.45,
    },
    public_status: mode === "not_graded" ? "not_graded_yet" : "graded",
    display_mode: mode,
    grade_letter: lettered ? "A" : null,
    facts: {
      rera_source_url: "https://example.com/gujrera-record",
      months_to_rera_date: 12,
      booked_units: 72,
      booked_share: 0.6,
      unit_carpet_sqft: { min: 650, max: 1100 },
      price: { per_sqft: 4250, as_of: "2026-10-15", basis: "unbooked" },
    },
    neighbourhood: {
      shops: 24,
      schools: 5,
      hospitals: 3,
      transit_metro_minutes: 18,
      as_of: "2026-12-04",
    },
    scorecard_standard: scorecard ? { met: true, failed: [] } : undefined,
    not_graded_reason:
      mode === "not_graded"
        ? "Delivery and location records are not complete enough for a useful public result."
        : null,
    overall: {
      band: lettered ? "A" : null,
      score: lettered ? 82 : null,
      output_level: lettered ? "full" : "partial",
      summary: lettered
        ? "The public record is strong on legal and delivery evidence, with some location gaps."
        : "The stored records support four checks; the remaining gaps are explained below.",
      confidence: lettered ? 0.8 : 0.55,
    },
    pillars: {
      safety: { score: lettered ? 80 : scorecard ? 76 : null, checks_scored: lettered ? 4 : scorecard ? 4 : 0 },
      worth: { score: lettered ? 72 : null, checks_scored: lettered ? 3 : 0 },
    },
    checks: makeChecks(mode),
    records_checked_at: "2026-12-06T02:00:00.000Z",
    graded_at: "2026-12-06T07:15:00.000Z",
    grading_steps: makeGradingSteps(),
    showcase_tags: [],
    attribution: "Source: GujRERA public records. Includes Overture Maps data.",
    methodology: { version: "2.1.0", hash: "abc123", grade_id: "grade-10038" },
  };
}
