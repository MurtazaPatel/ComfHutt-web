export const EVENT_PATH = "/event-pregrade";
export const EVENT_DATE_IST = "2026-12-10";
export const EVENT_VALID_FROM = "2026-12-10T00:00:00+05:30";
export const EVENT_VALID_UNTIL = "2026-12-11T00:00:00+05:30";
export const EVENT_END_MS = Date.parse(EVENT_VALID_UNTIL);

export const CHECK_NAMES = Object.freeze({
  L: "Legal record", D: "Construction & delivery", B: "Builder track record", C: "Paperwork & filings",
  X: "Neighbourhood", P: "Price", Z: "Land potential",
});
const BANDS = new Set(["A+", "A", "B+", "B", "C+", "C", "D"]);
const HASH = /^[a-f0-9]{64}$/;
const FIELDS = [
  "mode", "policy", "status", "event_date_ist", "valid_from", "valid_until", "publishable_as_official",
  "counted_toward_1500", "project", "event_score", "event_band", "checks", "legal_scope",
  "methodology_note", "methodology_hash", "evidence_pack_hash", "reasons",
];
const exact = (v, keys) => !!v && typeof v === "object" && !Array.isArray(v) &&
  Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k));
const text = (v, limit) => typeof v === "string" && v.trim() !== "" && v.length <= limit && !/\p{Cc}/u.test(v);
const score = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100;
const hash = (v) => typeof v === "string" && HASH.test(v);

export const isEventWindow = (nowMs) => Number.isFinite(nowMs) &&
  nowMs >= Date.parse(EVENT_VALID_FROM) && nowMs < EVENT_END_MS;

function checkedRow(v) {
  if (!exact(v, FIELDS) || v.mode !== "event_pregrade" || v.policy !== "crux_event_pregrade_dec10_v1" ||
      v.event_date_ist !== EVENT_DATE_IST || v.valid_from !== EVENT_VALID_FROM || v.valid_until !== EVENT_VALID_UNTIL ||
      v.publishable_as_official !== false || v.counted_toward_1500 !== false ||
      !["assessed", "unavailable"].includes(v.status) || !text(v.legal_scope, 800) || !text(v.methodology_note, 1000) ||
      !Array.isArray(v.reasons) || v.reasons.length > 20 || v.reasons.some((s) => !text(s, 350))) throw new Error("untrusted event result");
  const project = v.project;
  if (!exact(project, ["entity_id", "registration", "name"]) ||
      typeof project.entity_id !== "string" || !/^[1-9][0-9]{0,11}$/.test(project.entity_id) ||
      !text(project.registration, 220) || !/^PR\/GJ\/AHMEDABAD\//.test(project.registration) ||
      !text(project.name, 140)) throw new Error("untrusted event project");
  if (!Array.isArray(v.checks) || v.checks.length !== 7) throw new Error("untrusted event checks");
  const checks = new Map();
  for (const c of v.checks) {
    if (!exact(c, ["code", "label", "status", "score"]) || typeof c.code !== "string" || !Object.hasOwn(CHECK_NAMES, c.code) || checks.has(c.code) ||
        !text(c.label, 100) || !["scored", "not_assessed"].includes(c.status) ||
        (c.status === "scored" ? !score(c.score) : c.score !== null) ||
        (c.code === "Z" && c.status !== "not_assessed")) throw new Error("untrusted event check");
    checks.set(c.code, c);
  }
  if (v.status === "assessed") {
    if (!BANDS.has(v.event_band) || !score(v.event_score) || !hash(v.methodology_hash) || !hash(v.evidence_pack_hash) ||
        [...checks.values()].filter((c) => c.status === "scored").length !== 6) throw new Error("untrusted event letter");
  } else if (v.event_band !== null || v.event_score !== null ||
      (v.methodology_hash !== null && !hash(v.methodology_hash)) || (v.evidence_pack_hash !== null && !hash(v.evidence_pack_hash))) {
    throw new Error("unavailable event result with a letter or malformed evidence reference");
  }
  // No evidence or raw failure strings are sent to the HTML renderer.
  return {
    project, status: v.status, event_band: v.event_band, event_score: v.event_score, legal_scope: v.legal_scope,
    methodology_note: v.methodology_note, checks: Object.keys(CHECK_NAMES).map((code) => ({
      code, label: CHECK_NAMES[code], status: checks.get(code).status, score: checks.get(code).score,
    })),
  };
}

/** The file is a trusted local engine handoff; schema validation is not verification of its source. */
export function parseEventRows(input) {
  if (input == null) return [];
  const source = Array.isArray(input) ? input : [input];
  if (source.length > 12) throw new Error("too many event preview results");
  const rows = source.map(checkedRow);
  if (new Set(rows.map((v) => v.project.entity_id)).size !== rows.length ||
      new Set(rows.map((v) => v.project.registration.toUpperCase().replace(/\s+/g, ""))).size !== rows.length) {
    throw new Error("duplicate event project");
  }
  return rows;
}
