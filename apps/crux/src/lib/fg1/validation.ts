import type {
  BuyerNeed,
  BuyerNote,
  CheckCode,
  DisplayMode,
  GradeBand,
  GradePayload,
  HelpfulPaper,
  PublicEvent,
  PublicEventName,
  PublicIndex,
  PublicIndexRow,
  PublicStats,
  ShowcaseTag,
  StartingPoint,
} from "./types";

export interface CityCount {
  city: string;
  votes: number;
}

export type GradeResponse =
  | {
      status: "graded";
      display_mode: Exclude<DisplayMode, "not_graded">;
      payload: GradePayload;
    }
  | {
      status: "not_graded";
      display_mode: "not_graded";
      reason_code: string;
      payload: GradePayload;
    };

const DISPLAY_MODES = new Set<DisplayMode>(["lettered", "scorecard", "not_graded"]);
const GRADE_BANDS = new Set<GradeBand>(["A+", "A", "B+", "B", "C+", "C", "D"]);
const CHECK_CODES = new Set<CheckCode>(["L", "D", "B", "C", "X", "P", "Z"]);
const SHOWCASE_TAGS = new Set<ShowcaseTag>([
  "top_grade",
  "behind_schedule",
  "on_track",
  "completed",
  "good_price",
  "priced_high",
  "near_metro",
  "daily_needs_nearby",
  "filings_up_to_date",
  "missed_filings",
  "selling_fast",
  "experienced_builder",
]);
export const PUBLIC_EVENT_NAMES = new Set<PublicEventName>([
  "page_view",
  "search",
  "search_no_result",
  "chip_used",
  "surprise_me",
  "animation_completed",
  "animation_skipped",
  "grade_viewed",
  "check_expanded",
  "share",
  "notify_signup",
  "city_vote",
  "offline_mode",
  "feedback_opened",
  "feedback_sent",
  "question_asked",
  "claim_checked",
  "project_saved",
  "checklist_used",
  "compare_opened",
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === "string";
const isNullableString = (value: unknown): value is string | null =>
  value === null || isString(value);
const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const isNullableNumber = (value: unknown): value is number | null =>
  value === null || isNumber(value);
const isBoolean = (value: unknown): value is boolean => typeof value === "boolean";
const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isString);
const isDateString = (value: unknown): value is string =>
  isString(value) && value.length > 0 && Number.isFinite(Date.parse(value));
const isProjectId = (value: unknown): value is string =>
  isString(value) && /^\d{1,10}$/.test(value);

function isSafeHttpUrl(value: unknown): value is string {
  if (!isString(value) || value.length > 2_048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function isSource(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    isString(value.name) &&
    isString(value.credit) &&
    (value.url === null || isSafeHttpUrl(value.url)) &&
    isNullableString(value.as_of)
  );
}

function isCheck(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const state = value.state ?? value.status;
  if (value.state !== undefined && value.status !== undefined && value.state !== value.status) return false;
  return (
    isString(value.check_id) &&
    CHECK_CODES.has(value.check_id as CheckCode) &&
    isString(value.name) &&
    (value.pillar === "safety" || value.pillar === "worth") &&
    (state === "scored" || state === "not_assessed" || state === "coming_soon") &&
    isNullableNumber(value.score) &&
    isString(value.headline) &&
    isNullableString(value.reason) &&
    Array.isArray(value.sources) &&
    value.sources.every(isSource) &&
    isNumber(value.confidence)
  );
}

function isStep(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    (value.check_id === "records" ||
      (isString(value.check_id) && CHECK_CODES.has(value.check_id as CheckCode))) &&
    isString(value.label) &&
    isString(value.finding) &&
    (value.status === "ok" || value.status === "warn" || value.status === "missing")
  );
}

function isFacts(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (
    !isSafeHttpUrl(value.rera_source_url) ||
    !isNullableNumber(value.months_to_rera_date) ||
    !isNullableNumber(value.booked_units) ||
    !isNullableNumber(value.booked_share)
  ) {
    return false;
  }
  if (
    value.unit_carpet_sqft !== null &&
    (!isRecord(value.unit_carpet_sqft) ||
      !isNumber(value.unit_carpet_sqft.min) ||
      !isNumber(value.unit_carpet_sqft.max))
  ) {
    return false;
  }
  if (
    value.price !== null &&
    (!isRecord(value.price) ||
      !isNumber(value.price.per_sqft) ||
      !isDateString(value.price.as_of) ||
      (value.price.basis !== "unbooked" && value.price.basis !== "sold_out_booked") ||
      (value.price.covers !== undefined && value.price.covers !== "homes" && value.price.covers !== "commercial"))
  ) {
    return false;
  }
  return true;
}

function validPayloadShape(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value) || !isRecord(value.project) || !isRecord(value.overall) || !isRecord(value.pillars)) {
    return false;
  }
  const { project, overall, pillars } = value;
  if (
    value.payload_version !== 1 ||
    !isString(value.contracts_version) ||
    !isProjectId(project.project_id) ||
    !isNumber(project.gujrera_entity_id) ||
    !isNullableString(project.rera_registration) ||
    !isString(project.name) ||
    !isNullableString(project.promoter_name) ||
    !isNullableString(project.project_type) ||
    !isNullableString(project.gujrera_status) ||
    !isNullableString(project.district) ||
    !isNullableString(project.area) ||
    !isNullableString(project.rera_completion_date) ||
    !isNullableNumber(project.total_units) ||
    !isNullableNumber(project.lat) ||
    !isNullableNumber(project.lng) ||
    (value.public_status !== "graded" && value.public_status !== "not_graded_yet") ||
    (value.display_mode !== undefined &&
      (!isString(value.display_mode) || !DISPLAY_MODES.has(value.display_mode as DisplayMode))) ||
    (value.grade_letter !== undefined &&
      value.grade_letter !== null &&
      (!isString(value.grade_letter) || !GRADE_BANDS.has(value.grade_letter as GradeBand))) ||
    !isNullableString(value.not_graded_reason) ||
    (overall.band !== null && (!isString(overall.band) || !GRADE_BANDS.has(overall.band as GradeBand))) ||
    !isNullableNumber(overall.score) ||
    (overall.output_level !== "full" && overall.output_level !== "provisional" && overall.output_level !== "partial") ||
    !isString(overall.summary) ||
    !isNumber(overall.confidence) ||
    !isRecord(pillars.safety) ||
    !isRecord(pillars.worth) ||
    !isNullableNumber(pillars.safety.score) ||
    !isNumber(pillars.safety.checks_scored) ||
    !isNullableNumber(pillars.worth.score) ||
    !isNumber(pillars.worth.checks_scored) ||
    !Array.isArray(value.checks) ||
    value.checks.length !== 7 ||
    !value.checks.every(isCheck) ||
    !isDateString(value.records_checked_at) ||
    !isDateString(value.graded_at) ||
    !Array.isArray(value.grading_steps) ||
    !value.grading_steps.every(isStep) ||
    !Array.isArray(value.showcase_tags) ||
    !value.showcase_tags.every((tag) => isString(tag) && SHOWCASE_TAGS.has(tag as ShowcaseTag)) ||
    !(isString(value.attribution) || (isStringArray(value.attribution) && value.attribution.length > 0 && value.attribution.every((line) => line.length > 0))) ||
    !isRecord(value.methodology) ||
    !isString(value.methodology.version) ||
    !isString(value.methodology.hash) ||
    !isString(value.methodology.grade_id) ||
    (value.facts !== undefined && !isFacts(value.facts)) ||
    (value.scorecard_standard !== undefined &&
      (!isRecord(value.scorecard_standard) ||
        !isBoolean(value.scorecard_standard.met) ||
        !isStringArray(value.scorecard_standard.failed)))
  ) {
    return false;
  }
  if (value.neighbourhood !== undefined && value.neighbourhood !== null) {
    const n = value.neighbourhood;
    if (
      !isRecord(n) ||
      !isNullableNumber(n.shops) ||
      !isNullableNumber(n.schools) ||
      !isNullableNumber(n.hospitals) ||
      !isNullableNumber(n.transit_metro_minutes) ||
      !isNullableString(n.as_of)
    ) {
      return false;
    }
  }
  return true;
}

const NEEDS: ReadonlySet<string> = new Set(["living", "renting", "investing", "booking_soon"]);
const words = (value: unknown, max: number): string | null => (isString(value) && value.trim() && value.length <= max ? value.trim() : null);
const checkId = (value: unknown): CheckCode | null => (isString(value) && CHECK_CODES.has(value as CheckCode) ? value as CheckCode : null);
const listOf = <T>(value: unknown, max: number, read: (item: Record<string, unknown>) => T | null): T[] =>
  (Array.isArray(value) ? value : []).flatMap((item) => (isRecord(item) ? read(item) ?? [] : [])).slice(0, max);

/**
 * The three guidance lists. They sit beside the grade, so one bad line is left out and never costs the
 * reader the grade itself.
 */
function parseGuidance(value: Record<string, unknown>): Pick<GradePayload, "starting_points" | "buyer_notes" | "helpful_papers"> {
  const lists: Pick<GradePayload, "starting_points" | "buyer_notes" | "helpful_papers"> = {};
  if (value.starting_points !== undefined) {
    lists.starting_points = listOf<StartingPoint>(value.starting_points, 5, (item) => {
      const [id, check, saw, why, ask] = [words(item.id, 80), checkId(item.check_id), words(item.saw, 420), words(item.why, 400), words(item.ask_crux, 300)];
      const { tone, strength } = item;
      if (!id || !check || !saw || !why || !ask || (tone !== "look_closer" && tone !== "reassuring") || (strength !== 1 && strength !== 2 && strength !== 3)) return null;
      const suits = Array.isArray(item.suits) ? item.suits.filter((need): need is BuyerNeed => isString(need) && NEEDS.has(need)) : [];
      return { id, check_id: check, tone, strength, saw, why, ask_crux: ask, ask_builder: words(item.ask_builder, 400), suits };
    });
  }
  if (value.buyer_notes !== undefined) {
    lists.buyer_notes = listOf<BuyerNote>(value.buyer_notes, 12, (item) => {
      const [id, label, text, source, check] = [words(item.id, 80), words(item.label, 120), words(item.text, 600), words(item.source, 200), checkId(item.check_id)];
      return id && label && text && source && check ? { id, label, text, source, as_of: words(item.as_of, 40), check_id: check } : null;
    });
  }
  if (value.helpful_papers !== undefined) {
    lists.helpful_papers = listOf<HelpfulPaper>(value.helpful_papers, 12, (item) => {
      const paper = words(item.paper, 200);
      const helps = Array.isArray(item.helps) ? item.helps.flatMap((id) => checkId(id) ?? []) : [];
      return paper && helps.length > 0 ? { paper, helps } : null;
    });
  }
  return lists;
}

/**
 * Validate the public payload. The real contracts-2.1.3 fixture predates the two
 * display fields; only those missing fields are derived, never scores or checks.
 */
export function parseGradePayload(value: unknown): GradePayload {
  if (!validPayloadShape(value)) throw new TypeError("Invalid public grade payload");
  const checks = (value.checks as Array<Record<string, unknown>>).map((check) => ({
    ...check,
    state: check.state ?? check.status,
  })) as unknown as GradePayload["checks"];
  const payload = { ...(value as unknown as GradePayload), checks, ...parseGuidance(value) };
  const storedMode = value.display_mode as DisplayMode | undefined;
  const legacy = payload.contracts_version === "2.1.3" && storedMode === undefined && value.grade_letter === undefined;
  if (!legacy && (storedMode === undefined || value.grade_letter === undefined)) {
    throw new TypeError("Missing public grade display fields");
  }
  const band = legacy ? payload.overall.band : payload.grade_letter;
  const displayMode: DisplayMode =
    storedMode ??
    (value.public_status === "not_graded_yet" ? "not_graded" : band === null ? "scorecard" : "lettered");
  if (
    (displayMode === "lettered" &&
      (band === null || band !== payload.overall.band || payload.overall.output_level === "partial")) ||
    (!legacy && displayMode !== "lettered" && (band !== null || payload.overall.band !== null))
  ) {
    throw new TypeError("Inconsistent public grade letter");
  }
  if (
    (displayMode === "not_graded" && value.public_status !== "not_graded_yet") ||
    (displayMode !== "not_graded" && value.public_status !== "graded")
  ) {
    throw new TypeError("Inconsistent public grade status");
  }
  if (storedMode === displayMode && value.grade_letter !== undefined) return payload;
  return {
    ...payload,
    display_mode: displayMode,
    grade_letter: displayMode === "lettered" ? band : null,
  };
}

export function parseGradeResponse(value: unknown, notGraded = false): GradeResponse {
  if (!isRecord(value)) throw new TypeError("Invalid grade response");
  const payload = parseGradePayload(value.payload);
  if (value.display_mode !== undefined && value.display_mode !== payload.display_mode) {
    throw new TypeError("Mismatched public grade display mode");
  }
  if (payload.display_mode === "not_graded") {
    if (!notGraded && value.status !== "not_graded_yet") throw new TypeError("Invalid not-graded response");
    return {
      status: "not_graded",
      display_mode: "not_graded",
      reason_code: isString(value.reason_code) ? value.reason_code : "not_enough_records",
      payload,
    };
  }
  if (notGraded || value.status !== "graded") {
    throw new TypeError("Invalid graded response");
  }
  return { status: "graded", display_mode: payload.display_mode, payload };
}

function parseIndexRow(value: unknown): PublicIndexRow {
  if (
    !isRecord(value) ||
    !isProjectId(value.id) ||
    !isString(value.n) ||
    !isNullableString(value.b) ||
    !isNullableString(value.a) ||
    !isNullableString(value.d) ||
    !isNullableString(value.s) ||
    (value.g !== null && (!isString(value.g) || !GRADE_BANDS.has(value.g as GradeBand))) ||
    !isString(value.m) ||
    !DISPLAY_MODES.has(value.m as DisplayMode) ||
    !Array.isArray(value.t) ||
    !value.t.every((tag) => isString(tag) && SHOWCASE_TAGS.has(tag as ShowcaseTag)) ||
    !isNumber(value.w) ||
    value.w < 0 ||
    (value.ga !== undefined && value.ga !== null && !isDateString(value.ga)) ||
    (value.ra !== undefined && value.ra !== null && !isDateString(value.ra))
  ) {
    throw new TypeError("Invalid public index row");
  }
  return value as unknown as PublicIndexRow;
}

export function parsePublicIndex(value: unknown): PublicIndex {
  if (
    !isRecord(value) ||
    !isString(value.generated_at) ||
    !isBoolean(value.scorecard_live) ||
    !isNullableString(value.records_checked_at_max) ||
    !isNumber(value.count) ||
    !Number.isInteger(value.count) ||
    value.count < 0 ||
    !Array.isArray(value.rows)
  ) {
    throw new TypeError("Invalid public index");
  }
  const rows = value.rows.map(parseIndexRow);
  if (rows.length !== value.count) throw new TypeError("Public index count does not match rows");
  return {
    generated_at: value.generated_at,
    scorecard_live: value.scorecard_live,
    records_checked_at_max: value.records_checked_at_max,
    count: rows.length,
    rows,
  };
}

export function parsePublicStats(value: unknown): PublicStats {
  if (
    !isRecord(value) ||
    !isRecord(value.tags) ||
    !Object.values(value.tags).every((count) => isNumber(count) && Number.isInteger(count) && count >= 0)
  ) {
    throw new TypeError("Invalid public stats");
  }
  const counts = [value.lettered, value.scorecard, value.not_graded, value.graded, value.total];
  if (!counts.every((count) => isNumber(count) && Number.isInteger(count) && count >= 0)) {
    throw new TypeError("Invalid public stats counts");
  }
  if (!isBoolean(value.scorecard_live) || !isNullableString(value.records_checked_at_max) || !isString(value.generated_at)) {
    throw new TypeError("Invalid public stats metadata");
  }
  return value as unknown as PublicStats;
}

export function parseCityCounts(value: unknown): CityCount[] {
  if (!Array.isArray(value)) throw new TypeError("Invalid city counts");
  return value.map((entry) => {
    if (
      !isRecord(entry) ||
      !isString(entry.city) ||
      !isNumber(entry.votes) ||
      !Number.isInteger(entry.votes) ||
      entry.votes < 0
    ) {
      throw new TypeError("Invalid city count");
    }
    return { city: entry.city, votes: entry.votes };
  });
}

/** Whitelist the backend event contract. Unknown keys (including PII) are dropped. */
export function sanitizePublicEvent(value: unknown): PublicEvent | null {
  if (!isRecord(value) || !isString(value.name) || !PUBLIC_EVENT_NAMES.has(value.name as PublicEventName)) {
    return null;
  }
  if (!isDateString(value.ts) || !isString(value.session_rand) || !/^[A-Za-z0-9_-]{8,40}$/.test(value.session_rand)) {
    return null;
  }
  const event: PublicEvent = {
    ts: value.ts,
    name: value.name as PublicEventName,
    session_rand: value.session_rand,
  };
  if (isProjectId(value.project_id)) event.project_id = value.project_id;
  if (isString(value.tag) && /^[\w .:/-]{1,40}$/.test(value.tag)) event.tag = value.tag;
  if (isString(value.utm_source) && /^[\w .:/-]{1,40}$/.test(value.utm_source)) {
    event.utm_source = value.utm_source;
  }
  if (isNumber(value.query_len) && Number.isInteger(value.query_len) && value.query_len >= 0 && value.query_len <= 200) {
    event.query_len = value.query_len;
  }
  if (isString(value.event_id) && /^[A-Za-z0-9_-]{16,40}$/.test(value.event_id)) event.event_id = value.event_id;
  return event;
}

export function isValidProjectId(value: string): boolean {
  return isProjectId(value);
}
