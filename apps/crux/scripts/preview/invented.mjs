// Invented data for the signed-in pages of the local preview. Nothing here describes a real project, builder or person.
const day = 86_400_000;
const ago = (days) => new Date(Date.now() - days * day).toISOString();

const PROPERTIES = [
  { id: "00000000-0000-4000-8000-000000000001", address: "TEST Riverside Heights, Test Area North, Ahmedabad, Gujarat", score: 78, grade: "B+", days: 1 },
  { id: "00000000-0000-4000-8000-000000000002", address: "TEST Garden Residency, Test Area South, Ahmedabad, Gujarat", score: 86, grade: "A", days: 4 },
  { id: "00000000-0000-4000-8000-000000000003", address: "TEST Twin Court, Test Area West, Ahmedabad, Gujarat", score: 58, grade: "C+", days: 9 },
  { id: "00000000-0000-4000-8000-000000000004", address: "TEST Lake View, Test Area South, Ahmedabad, Gujarat", score: null, grade: undefined, days: 12 },
];
const added = new Map();
const finished = new Set();
const watching = new Set();
export const CARD_TOKEN = "preview-card";

const property = (id) => PROPERTIES.find((item) => item.id === id) ?? added.get(id) ?? null;

function score(item) {
  const oneCheck = (code, value, verdict, assessed = true) => ({ code, score: value, confidence: assessed ? 0.7 : 0.1, coverage: assessed ? 0.8 : 0, verdict, not_assessed: !assessed, evidence_refs: [{ ref: "test", source: "gujrera:form3", tier: "T1", observed_at: ago(20) }] });
  return {
    id: `score-${item.id}`, property_id: item.id, intent_profile: "balanced", lifecycle_stage: "under_construction", macro_cycle: "growth",
    score_composite: item.score, score_breakdown: {}, data_sources_used: ["TEST GujRERA record", "TEST tribunal record"], confidence_score: 0.7,
    crux_version: "TEST", methodology_hash: "test", degraded: false, clarifications_requested: [], weight_adjustments: [],
    created_at: ago(item.days), ttl_expires_at: ago(-30), grade: item.grade, cohort: null, cohort_percentile: null, gates_applied: [], legal_summary: null,
    module_scores: [
      oneCheck("L", 80, "TEST: no matching case in the invented record."), oneCheck("D", 74, "TEST: progress is close to the filed schedule."),
      oneCheck("T", 82, "TEST: 5 of 5 invented projects finished."), oneCheck("F", 70, "TEST: invented finance filing on record."),
      oneCheck("C", 61, "TEST: the latest invented filing is late."), oneCheck("X", 77, "TEST: daily needs within 1 km."), oneCheck("P", 0, "TEST: not enough invented prices.", false),
    ],
    price_assessed: false, freshness: "fresh",
  };
}

const card = (item) => ({
  card_id: "test-card", share_token: CARD_TOKEN, view_count: 1, created_at: ago(1), expires_at: ago(-60),
  card_data: {
    address: item.address, city: "Ahmedabad", state: "Gujarat", property_type: "residential_apartment", score_composite: item.score, score_breakdown: {}, confidence_score: 0.7,
    intent_profile: "balanced", data_sources_used: ["TEST GujRERA record"], crux_version: "TEST", scored_at: ago(item.days),
    summary: "TEST DATA. This card describes an invented project, so the page can be looked at.", risk_flags: ["TEST: the latest invented filing is late."],
    positive_signals: ["TEST: progress is close to the filed schedule."], sebi_disclaimer: "TEST DATA. Not a valuation and not advice.", generated_at: ago(1), deep_link: null,
  },
});

const ok = (data, status = 200) => ({ status, body: { success: true, data } });
const no = (status, message) => ({ status, body: { success: false, error: { code: "PREVIEW", message } } });

/** Answers one /api/crux request, or returns null when the preview has nothing for it. */
export function invented({ method, path, token, body, origin }) {
  if (path === "/auth/me") {
    if (!token) return no(401, "Sign in to see this.");
    const isNew = token.startsWith("preview_new") && !finished.has(token);
    return ok({ userId: token, email: "preview@example.com", phone: null, displayName: "Preview Account", planTier: "free", watchCredits: 3 - watching.size, totalSearches: PROPERTIES.length, isNewUser: isNew, createdAt: ago(20) });
  }
  if (path === "/auth/onboarding-complete") { finished.add(token); return ok({}); }
  if (path === "/auth/migrate-anon") return ok({ migrated: 0 });
  if (path === "/searches/recent") {
    const own = token?.startsWith("preview_new") ? [] : PROPERTIES;
    return ok({ searches: [...added.values(), ...own].map((item) => ({ id: item.id, propertyId: item.id, addressRaw: item.address, cruxScore: item.score, scoreGrade: item.grade, searchedAt: ago(item.days) })) });
  }
  if (path === "/property" && method === "POST") {
    const id = `00000000-0000-4000-8000-${String(100 + added.size).padStart(12, "0")}`;
    added.set(id, { id, address: `TEST result for: ${String(body?.address ?? "").slice(0, 80)}, Ahmedabad, Gujarat`, score: 72, grade: "B", days: 0 });
    const item = added.get(id);
    return ok({ id, address_raw: item.address, address_normalized: null, city: "Ahmedabad", state: "Gujarat" });
  }
  if (path === "/disclosure") return { status: 200, body: { success: true, checks: [{ title: "TEST check.", body: "Invented text for the preview." }], notChecked: [{ title: "TEST gap.", body: "Invented text for the preview." }], sourceTemplate: "TEST DATA as of {date of the data}. Confidence {x}." } };
  if (path === "/watch/credits") return ok({ credits_remaining: 3 - watching.size, credits_total: 3, credits_used: watching.size });
  if (path === "/projects/search") return ok([]);
  if (path === "/anon/quota") return ok({ reportCount: 0, maxReports: 3 });
  const [, kind, id, rest] = path.split("/");
  if (kind === "card" && id === "share") return rest === CARD_TOKEN ? ok(card(PROPERTIES[0])) : no(404, "No such card.");
  if (kind === "fact-sheets") return id === "9001" ? ok({ entity_id: 9001, text: "TEST DATA. This fact sheet describes an invented project, so the page can be looked at.\nThe invented project has 120 homes and a completion date of 31 December 2027.\nSource: GujRERA filings, as of 5 December 2026", as_of: ago(20), project_name: "TEST Riverside Heights", reg_no: "TEST-NOT-A-RERA-NUMBER", grade: "B+", property_id: PROPERTIES[0].id }) : no(404, "No fact sheet.");
  const item = property(id);
  if (!item) return ["property", "score", "report", "card", "watch"].includes(kind) ? no(404, "This project was not found in the preview.") : null;
  if (kind === "property") return ok({ id: item.id, address_raw: item.address, address_normalized: null, city: "Ahmedabad", state: "Gujarat" });
  if (kind === "card") return ok({ share_token: CARD_TOKEN, share_url: `${origin}/card/${CARD_TOKEN}`, card_id: "test-card", expires_at: ago(-60) });
  if (kind === "watch") { watching.add(id); return ok({ already_watching: false, creditsRemaining: 3 - watching.size, message: "TEST: watch registered.", monitoring_status: "pending_activation", monitoring_note: "Alerts are not live yet." }); }
  if (kind === "report") return ok({ property_id: id, summary: `TEST DATA. An invented report for ${item.address.split(",")[0]}.`, category_narratives: { legal_title: "TEST: no matching case in the invented record.", developer_reliability: "TEST: 5 of 5 invented projects finished." }, risk_flags: ["TEST: the latest invented filing is late."], positive_signals: ["TEST: progress is close to the filed schedule."], research_highlights: [], citations: [], sebi_disclaimer: "TEST DATA. Not a valuation and not advice.", crux_version: "TEST", generated_at: ago(1) });
  if (kind === "score") {
    if (item.score === null) { item.score = 66; item.grade = "B"; }
    return rest === "stream" ? { stream: ["Reading the invented record", "Checking the invented filings"], done: score(item) } : ok(score(item));
  }
  return null;
}
