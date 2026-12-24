import { isTrial, TRIAL_NOTE } from "./trial";
import { CHECK_ORDER, formatDate, formatNumber, safeHttpUrl } from "@/components/fg1/format";
import type { CheckCode, GradePayload, GradingStep, PayloadCheck } from "@/lib/fg1/types";

/**
 * Suggested answers, built by plain code from one stored grade payload.
 *
 * Nothing here calls a model or the network. Every sentence is either a value
 * already in the payload or a fixed sentence about that value being absent, and
 * every point carries the source and date the payload gives for it. If the
 * payload lacks a fact, the answer says so; it never estimates one.
 */
export type QuestionId = "why" | "on_time" | "missing" | "ask_builder";

export interface AnswerSource {
  name: string;
  /** Reads after the name, e.g. "as of 5 Dec 2026". */
  dated: string;
  url: string | null;
}

export interface AnswerPoint {
  /** Set in bold before the text, when the point is about a named check or item. */
  label?: string;
  text: string;
  sources: AnswerSource[];
}

export interface Answer {
  /** "check" explains one check, for words picked out of it. It is not one of the suggested questions. */
  question: QuestionId | "check";
  projectId: string;
  projectName: string;
  /** The grade it was built from, so an answer from before an update can say so. */
  gradeId: string;
  lead: AnswerPoint;
  points: AnswerPoint[];
  /** Fixed closing line, never a finding. */
  close?: string;
}

export const QUESTIONS: Record<QuestionId, string> = {
  why: "Why this grade?",
  on_time: "Is it on time?",
  missing: "What is missing?",
  ask_builder: "What should I ask the builder?",
};

export const NOT_IN_RECORDS = "isn’t in the records CRUX reads";
export const NO_ADVICE = "CRUX doesn’t tell you whether to buy. That decision is yours.";

/** What helps next after each answer, so the row of questions moves on with the reader. */
const FOLLOWS: Record<QuestionId, QuestionId[]> = {
  why: ["missing", "ask_builder", "on_time"],
  on_time: ["ask_builder", "missing", "why"],
  missing: ["ask_builder", "on_time", "why"],
  ask_builder: ["on_time", "missing", "why"],
};

/** Every question stays on offer. The ones already asked about this project go to the end. */
export function nextQuestions(payload: GradePayload, asked: readonly QuestionId[]): QuestionId[] {
  const offered = questionsFor(payload);
  const last = asked.at(-1);
  const order = last ? [...FOLLOWS[last], last] : offered;
  const allowed = order.filter((question) => offered.includes(question));
  return [...allowed.filter((question) => !asked.includes(question)), ...allowed.filter((question) => asked.includes(question))];
}

/** A project with no grade already states its reason, so "Why this grade?" is not offered. */
export function questionsFor(payload: GradePayload): QuestionId[] {
  return payload.display_mode === "not_graded"
    ? ["on_time", "missing", "ask_builder"]
    : ["why", "on_time", "missing", "ask_builder"];
}

function recordSource(payload: GradePayload): AnswerSource {
  return {
    name: "GujRERA public records",
    dated: `records read ${formatDate(payload.records_checked_at)}`,
    url: safeHttpUrl(payload.facts?.rera_source_url ?? null),
  };
}

function gradeSource(payload: GradePayload): AnswerSource {
  return { name: "CRUX stored grade", dated: `graded on ${formatDate(payload.graded_at)}`, url: null };
}

function checkSources(check: PayloadCheck, payload: GradePayload): AnswerSource[] {
  if (check.sources.length === 0) return [gradeSource(payload)];
  return check.sources.map((source) => ({
    name: source.name,
    dated: source.as_of ? `as of ${formatDate(source.as_of)}` : "date not given",
    url: safeHttpUrl(source.url),
  }));
}

/** A step belongs to its check's sources; a records step belongs to GujRERA. */
function stepSources(step: GradingStep, payload: GradePayload): AnswerSource[] {
  const check = payload.checks.find((item) => item.check_id === step.check_id);
  return check ? checkSources(check, payload) : [recordSource(payload)];
}

function orderedChecks(payload: GradePayload): PayloadCheck[] {
  return CHECK_ORDER.flatMap((id) => payload.checks.filter((check) => check.check_id === id));
}

function gapReason(check: PayloadCheck): string {
  return check.reason
    ?? (check.state === "coming_soon"
      ? "This check is not available yet."
      : "The available records were not enough to assess it.");
}

function sentence(text: string): string {
  const trimmed = text.trim();
  return /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function why(payload: GradePayload): Pick<Answer, "lead" | "points"> {
  const checks = orderedChecks(payload);
  const scored = checks.filter((check) => check.state === "scored");
  const opening = payload.display_mode === "lettered" && payload.grade_letter
    ? `${payload.project.name} has a stored grade of ${payload.grade_letter}.${isTrial(payload.project.project_id) ? ` ${TRIAL_NOTE}` : ""}`
    : payload.display_mode === "scorecard"
      ? `${payload.project.name} has a Scorecard, not a letter: ${scored.length} of 7 checks are scored.`
      : `${payload.project.name} has no grade yet. ${sentence(payload.not_graded_reason ?? "The stored record gives no reason")}`;
  const points = scored.map((check) => ({
    label: check.score === null ? check.name : `${check.name}, ${Math.round(check.score)} of 100`,
    // The reason on a scored check is its caution ("not a clean record", "a neutral starting point"): never drop it.
    text: [sentence(check.headline), check.reason ? sentence(check.reason) : ""].filter(Boolean).join(" "),
    sources: checkSources(check, payload),
  }));
  const unscored = checks.filter((check) => check.state !== "scored");
  if (unscored.length > 0) {
    points.push({
      label: "Not scored",
      text: sentence(unscored.map((check) => check.name).join(", ")),
      sources: [gradeSource(payload)],
    });
  }
  return {
    lead: {
      text: payload.display_mode === "not_graded" ? opening : `${opening} ${sentence(payload.overall.summary)}`,
      sources: [gradeSource(payload)],
    },
    points,
  };
}

function onTime(payload: GradePayload): Pick<Answer, "lead" | "points"> {
  const { project, facts } = payload;
  const records = recordSource(payload);
  const due = project.rera_completion_date;
  const dueMs = due ? Date.parse(due) : Number.NaN;
  const points: AnswerPoint[] = [];

  let lead: string;
  if (!due || !Number.isFinite(dueMs)) {
    lead = `The RERA completion date for ${project.name} ${NOT_IN_RECORDS}, so CRUX can’t say.`;
  } else {
    // Compared with the day of grading, not today: that is what the payload knows.
    const months = facts?.months_to_rera_date;
    const rounded = typeof months === "number" ? Math.round(months) : null;
    const unit = (count: number) => `${count} ${count === 1 ? "month" : "months"}`;
    const timing = rounded === null
      ? dueMs < Date.parse(payload.graded_at) ? "had already passed" : "had not passed yet"
      : rounded > 0 ? `was ${unit(rounded)} away`
        : rounded < 0 ? `was ${unit(Math.abs(rounded))} past` : "was about due";
    lead = `The RERA completion date on record for ${project.name} is ${formatDate(due)}. When CRUX graded it on ${formatDate(payload.graded_at)}, that date ${timing}.`;
  }

  points.push({
    label: "GujRERA status",
    text: project.gujrera_status ? sentence(project.gujrera_status) : `This ${NOT_IN_RECORDS}.`,
    sources: [records],
  });
  const delivery = payload.checks.find((check) => check.check_id === "D");
  if (delivery) {
    points.push({
      label: delivery.name,
      text: delivery.state === "scored"
        ? [sentence(delivery.headline), delivery.reason ? sentence(delivery.reason) : ""].filter(Boolean).join(" ")
        : `Not scored. ${sentence(gapReason(delivery))}`,
      sources: checkSources(delivery, payload),
    });
  }
  for (const step of payload.grading_steps.filter((item) => item.check_id === "D" && item.status !== "missing")) {
    points.push({ label: step.label, text: sentence(step.finding), sources: stepSources(step, payload) });
  }
  return { lead: { text: lead, sources: [records] }, points };
}

/** Details a buyer would expect that the stored record does not hold. */
export function absentFacts({ project, facts }: GradePayload): string[] {
  return [
    !project.rera_registration && "GujRERA registration number",
    !project.promoter_name && "builder name",
    !project.rera_completion_date && "RERA completion date",
    project.total_units === null && "total units",
    facts?.booked_units == null && "booked units",
    !facts?.unit_carpet_sqft && "carpet-area range",
    !facts?.price && "recent price",
  ].filter((item): item is string => Boolean(item));
}

function missing(payload: GradePayload): Pick<Answer, "lead" | "points"> {
  const { project } = payload;
  const records = recordSource(payload);
  const points: AnswerPoint[] = orderedChecks(payload)
    .filter((check) => check.state !== "scored" || check.reason)
    .map((check) => ({
      label: check.state === "scored" ? `${check.name}, partly checked` : check.name,
      text: sentence(gapReason(check)),
      sources: checkSources(check, payload),
    }));
  for (const step of payload.grading_steps.filter((item) => item.status === "missing")) {
    points.push({ label: step.label, text: sentence(step.finding), sources: stepSources(step, payload) });
  }
  const absent = absentFacts(payload);
  if (absent.length > 0) {
    points.push({ label: "Not on the stored record", text: sentence(absent.join(", ")), sources: [records] });
  }
  return {
    lead: {
      text: points.length > 0
        ? `These are the gaps in the stored record for ${project.name}. A gap means CRUX has not seen it, not that something is wrong.`
        : `No evidence gaps were listed in the stored record for ${project.name}.`,
      sources: [gradeSource(payload)],
    },
    points,
  };
}

/** The paper that would fill each gap. Location is left out: it is not the builder's to answer. */
const ASK_FOR: Partial<Record<CheckCode, string>> = {
  L: "Ask for the title report and a written list of any pending cases.",
  D: "Ask for the current construction stage and possession date in writing.",
  B: "Ask for a list of the builder’s finished projects with their RERA numbers and completion dates.",
  C: "Ask for the latest quarterly filing and the approval papers.",
  P: "Ask for the full cost sheet, with every charge listed.",
  Z: "Ask for the approved plan and the zoning certificate.",
};

function askBuilder(payload: GradePayload): Pick<Answer, "lead" | "points" | "close"> {
  const { project, facts } = payload;
  const records = recordSource(payload);
  const points: AnswerPoint[] = [];
  const covered = new Set<CheckCode>();

  if (project.rera_completion_date) {
    covered.add("D");
    points.push({
      label: "Possession date",
      text: `GujRERA shows ${formatDate(project.rera_completion_date)}. Ask what date the agreement will carry, and the reason for any difference.`,
      sources: [records],
    });
  }
  for (const step of payload.grading_steps.filter((item) => item.status === "warn")) {
    points.push({
      label: step.label,
      text: `The record says: ${sentence(step.finding)} Ask the builder to explain this and show the paper behind it.`,
      sources: stepSources(step, payload),
    });
  }
  if (facts?.price) {
    covered.add("P");
    points.push({
      label: "Price",
      text: `The recorded price is ₹${formatNumber(facts.price.per_sqft)} per sq ft. Ask for the full cost sheet and what explains any difference.`,
      sources: [{ ...records, dated: `price as of ${formatDate(facts.price.as_of)}` }],
    });
  }
  for (const check of orderedChecks(payload)) {
    const request = ASK_FOR[check.check_id];
    if (check.state === "scored" || !request || covered.has(check.check_id)) continue;
    points.push({
      label: check.name,
      text: `CRUX could not score this. ${request}`,
      sources: checkSources(check, payload),
    });
  }
  return {
    lead: {
      text: points.length > 0
        ? `These questions come from what the stored record for ${project.name} shows and what it leaves out.`
        : `The stored record for ${project.name} raises no specific question.`,
      sources: [gradeSource(payload)],
    },
    points,
    close: NO_ADVICE,
  };
}

/** One check in the record's own words, with its caution and sources. */
export function explainCheck(checkId: CheckCode, payload: GradePayload): Answer | null {
  const check = payload.checks.find((item) => item.check_id === checkId);
  if (!check) return null;
  const { project } = payload;
  const scored = payload.display_mode !== "not_graded" && check.state === "scored" && check.score !== null;
  const text = scored ? [sentence(check.headline), check.reason ? sentence(check.reason) : ""].filter(Boolean).join(" ") : sentence(gapReason(check));
  return {
    question: "check", projectId: project.project_id, projectName: project.name, gradeId: payload.methodology.grade_id, points: [],
    lead: { label: scored ? `${check.name}, ${Math.round(check.score!)} of 100` : check.name, text, sources: checkSources(check, payload) },
  };
}

/** The suggested question a typed one is plainly about, for when only the plain answers are there. */
export function closestQuestion(text: string): QuestionId | null {
  const asked = text.toLowerCase();
  if (/\b(?:on time|late|delay\w*|possession|completion|finish\w*|ready|handover)\b/.test(asked)) return "on_time";
  if (/\b(?:ask|question\w*)\b.*\b(?:builder|broker|developer|site visit)\b/.test(asked)) return "ask_builder";
  if (/\b(?:missing|gaps?|not (?:checked|searched|scored)|unchecked|incomplete)\b/.test(asked)) return "missing";
  if (/\b(?:grade|score|letter|rating)\b/.test(asked)) return "why";
  return null;
}

const BUILDERS = { why, on_time: onTime, missing, ask_builder: askBuilder };

export function buildAnswer(question: QuestionId, payload: GradePayload): Answer {
  return {
    question,
    projectId: payload.project.project_id,
    projectName: payload.project.name,
    gradeId: payload.methodology.grade_id,
    ...BUILDERS[question](payload),
  };
}

/** Stable text for one source, used for display and to spot repeats. */
export function sourceText(source: AnswerSource): string {
  return source.dated ? `${source.name}, ${source.dated}` : source.name;
}
