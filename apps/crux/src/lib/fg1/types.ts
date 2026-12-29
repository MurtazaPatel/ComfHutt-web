/** Public, precomputed CGM-2.1 data. No private visitor data belongs in these types. */
export type CheckCode = "L" | "D" | "B" | "C" | "X" | "P" | "Z";
export type DisplayMode = "lettered" | "scorecard" | "not_graded";
export type GradeBand = "A+" | "A" | "B+" | "B" | "C+" | "C" | "D";
export type ShowcaseTag =
  | "top_grade" | "behind_schedule" | "on_track" | "completed"
  | "good_price" | "priced_high" | "near_metro" | "daily_needs_nearby"
  | "filings_up_to_date" | "missed_filings" | "selling_fast" | "experienced_builder";

export interface PayloadSource {
  name: string;
  credit: string;
  url: string | null;
  as_of: string | null;
}

export interface PayloadCheck {
  check_id: CheckCode;
  name: string;
  pillar: "safety" | "worth";
  state: "scored" | "not_assessed" | "coming_soon";
  /** Contracts 2.1.4 also emits status; the client normalises it to state for older fixtures. */
  status?: "scored" | "not_assessed" | "coming_soon";
  score: number | null;
  headline: string;
  reason: string | null;
  sources: PayloadSource[];
  confidence: number;
}

export interface GradingStep {
  check_id: CheckCode | "records";
  label: string;
  finding: string;
  status: "ok" | "warn" | "missing";
}

export interface PayloadFacts {
  rera_source_url: string;
  months_to_rera_date: number | null;
  booked_units: number | null;
  booked_share: number | null;
  unit_carpet_sqft: { min: number; max: number } | null;
  price: { per_sqft: number; as_of: string; basis: "unbooked" | "sold_out_booked";
    /** Set when the project also has units of another kind that this price leaves out. Absent on records before contracts 2.1.8. */
    covers?: "homes" | "commercial" } | null;
}

export interface GradePayload {
  payload_version: 1;
  contracts_version: string;
  project: {
    project_id: string;
    gujrera_entity_id: number;
    rera_registration: string | null;
    name: string;
    promoter_name: string | null;
    project_type: string | null;
    gujrera_status: string | null;
    district: string | null;
    area: string | null;
    rera_completion_date: string | null;
    total_units: number | null;
    lat: number | null;
    lng: number | null;
  };
  public_status: "graded" | "not_graded_yet";
  display_mode: DisplayMode;
  grade_letter: GradeBand | null;
  /** Additive in contracts 2.1.4. Optional while the web runs on the 2.1.3 fixture. */
  facts?: PayloadFacts;
  neighbourhood?: {
    shops: number | null;
    schools: number | null;
    hospitals: number | null;
    transit_metro_minutes: number | null;
    as_of: string | null;
  } | null;
  scorecard_standard?: { met: boolean; failed: string[] };
  starting_points?: StartingPoint[];
  buyer_notes?: BuyerNote[];
  helpful_papers?: HelpfulPaper[];
  not_graded_reason: string | null;
  overall: {
    band: GradeBand | null;
    score: number | null;
    output_level: "full" | "provisional" | "partial";
    summary: string;
    confidence: number;
  };
  pillars: {
    safety: { score: number | null; checks_scored: number };
    worth: { score: number | null; checks_scored: number };
  };
  checks: PayloadCheck[];
  records_checked_at: string;
  graded_at: string;
  grading_steps: GradingStep[];
  showcase_tags: ShowcaseTag[];
  attribution: string | string[];
  methodology: { version: string; hash: string; grade_id: string };
}

/** Compact row from GET /api/cgm21/public/index. */
export type BuyerNeed = "living" | "renting" | "investing" | "booking_soon";

/** One place to begin, built by the grading code from filed figures. A question, never a verdict. */
export interface StartingPoint {
  id: string;
  check_id: CheckCode;
  tone: "look_closer" | "reassuring";
  strength: 1 | 2 | 3;
  saw: string;
  why: string;
  ask_crux: string;
  ask_builder: string | null;
  suits: BuyerNeed[];
}

/** A condition printed on an approved plan. */
export interface BuyerNote {
  id: string;
  label: string;
  text: string;
  source: string;
  as_of: string | null;
  check_id: CheckCode;
}

/** A paper that could improve the grade. */
export interface HelpfulPaper {
  paper: string;
  helps: CheckCode[];
}

export interface PublicIndexRow {
  id: string;
  n: string;
  b: string | null;
  a: string | null;
  d: string | null;
  s: string | null;
  g: string | null;
  m: DisplayMode;
  t: ShowcaseTag[];
  w: number;
  /** When it was graded, and when its records were last read. Older lists carry neither. */
  ga?: string | null;
  ra?: string | null;
}

export interface PublicIndex {
  generated_at: string;
  scorecard_live: boolean;
  records_checked_at_max: string | null;
  count: number;
  rows: PublicIndexRow[];
}

export interface PublicStats {
  lettered: number;
  scorecard: number;
  not_graded: number;
  graded: number;
  total: number;
  tags: Record<string, number>;
  scorecard_live: boolean;
  records_checked_at_max: string | null;
  generated_at: string;
}

export type PublicEventName =
  | "page_view" | "search" | "search_no_result" | "chip_used" | "surprise_me"
  | "animation_completed" | "animation_skipped" | "grade_viewed" | "check_expanded"
  | "share" | "notify_signup" | "city_vote" | "offline_mode" | "feedback_opened" | "feedback_sent"
  | "question_asked" | "claim_checked" | "project_saved" | "checklist_used" | "compare_opened";

export interface PublicEvent {
  ts: string;
  name: PublicEventName;
  session_rand: string;
  project_id?: string;
  tag?: string;
  utm_source?: string;
  query_len?: number;
  /** Made once for each action, so one that is sent twice is stored once. */
  event_id?: string;
}
