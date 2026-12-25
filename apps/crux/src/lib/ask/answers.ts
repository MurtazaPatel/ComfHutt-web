import { isTrial } from "./trial";
import type { Words } from "./words/en";
import { asFiled, CHECK_ORDER, formatDate, formatNumber, safeHttpUrl } from "@/components/fg1/format";
import type { CheckCode, GradePayload, GradingStep, PayloadCheck } from "@/lib/fg1/types";

/**
 * Suggested answers, built by plain code from one stored grade payload.
 *
 * Nothing here calls a model or the network. Every sentence is either a value
 * already in the payload or a fixed sentence about that value being absent, and
 * every point carries the source and date the payload gives for it. If the
 * payload lacks a fact, the answer says so; it never estimates one.
 *
 * The fixed sentences come from `words`, so an answer is built again, never translated, in another language.
 */
export const QUESTION_IDS = ["why", "on_time", "missing", "ask_builder"] as const;
export type QuestionId = (typeof QUESTION_IDS)[number];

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

function recordSource(payload: GradePayload, words: Words): AnswerSource {
  return {
    name: words.ready.records,
    dated: words.ready.recordsRead({ date: formatDate(payload.records_checked_at, words) }),
    url: safeHttpUrl(payload.facts?.rera_source_url ?? null),
  };
}

function gradeSource(payload: GradePayload, words: Words): AnswerSource {
  return { name: words.ready.storedGrade, dated: words.ready.gradedOn({ date: formatDate(payload.graded_at, words) }), url: null };
}

function checkSources(check: PayloadCheck, payload: GradePayload, words: Words): AnswerSource[] {
  if (check.sources.length === 0) return [gradeSource(payload, words)];
  return check.sources.map((source) => ({
    name: source.name,
    dated: source.as_of ? words.ready.asOf({ date: formatDate(source.as_of, words) }) : words.ready.noDate,
    url: safeHttpUrl(source.url),
  }));
}

/** A step belongs to its check's sources; a records step belongs to GujRERA. */
function stepSources(step: GradingStep, payload: GradePayload, words: Words): AnswerSource[] {
  const check = payload.checks.find((item) => item.check_id === step.check_id);
  return check ? checkSources(check, payload, words) : [recordSource(payload, words)];
}

function orderedChecks(payload: GradePayload): PayloadCheck[] {
  return CHECK_ORDER.flatMap((id) => payload.checks.filter((check) => check.check_id === id));
}

function gapReason(check: PayloadCheck, words: Words): string {
  return check.reason ?? (check.state === "coming_soon" ? words.ready.checkComing : words.ready.checkTooLittle);
}

/** With the full stop it may lack, so sentences can follow one another. */
export function sentence(text: string): string {
  const trimmed = text.trim();
  return /[.!?…।]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/** What a scored check found, with its caution. */
const found = (check: PayloadCheck) => [sentence(check.headline), check.reason ? sentence(check.reason) : ""].filter(Boolean).join(" ");

function why(payload: GradePayload, words: Words): Pick<Answer, "lead" | "points"> {
  const project = payload.project.name;
  const checks = orderedChecks(payload);
  const scored = checks.filter((check) => check.state === "scored");
  const opening = payload.display_mode === "lettered" && payload.grade_letter
    ? [words.ready.hasGrade({ project, letter: payload.grade_letter }), isTrial(payload.project.project_id) && !payload.overall.summary.startsWith(words.trial.note) ? words.trial.note : ""].filter(Boolean).join(" ")
    : payload.display_mode === "scorecard"
      ? words.ready.hasScorecard({ project, scored: scored.length })
      : words.ready.hasNoGrade({ project, reason: sentence(payload.not_graded_reason ?? words.ready.noReason) });
  const points = scored.map((check) => ({
    label: check.score === null ? check.name : words.ready.checkScore({ check: check.name, score: Math.round(check.score) }),
    // The reason on a scored check is its caution ("not a clean record", "a neutral starting point"): never drop it.
    text: found(check),
    sources: checkSources(check, payload, words),
  }));
  const unscored = checks.filter((check) => check.state !== "scored");
  if (unscored.length > 0) {
    points.push({
      label: words.ready.notScored,
      text: sentence(words.common.list(unscored.map((check) => check.name))),
      sources: [gradeSource(payload, words)],
    });
  }
  return {
    lead: {
      text: payload.display_mode === "not_graded" ? opening : `${opening} ${sentence(payload.overall.summary)}`,
      sources: [gradeSource(payload, words)],
    },
    points,
  };
}

function onTime(payload: GradePayload, words: Words): Pick<Answer, "lead" | "points"> {
  const { project, facts } = payload;
  const records = recordSource(payload, words);
  const due = project.rera_completion_date;
  const dueMs = due ? Date.parse(due) : Number.NaN;
  const points: AnswerPoint[] = [];

  let lead: string;
  if (!due || !Number.isFinite(dueMs)) {
    lead = words.ready.completionUnknown({ project: project.name });
  } else {
    // Compared with the day of grading, not today: that is what the payload knows.
    const months = facts?.months_to_rera_date;
    const rounded = typeof months === "number" ? Math.round(months) : null;
    const known = { project: project.name, date: formatDate(due, words), graded: formatDate(payload.graded_at, words) };
    if (rounded === null) lead = dueMs < Date.parse(payload.graded_at) ? words.ready.completionPassed(known) : words.ready.completionAhead(known);
    else if (rounded === 0) lead = words.ready.completionNow(known);
    else lead = rounded > 0 ? words.ready.completionMonthsAway({ ...known, months: rounded }) : words.ready.completionMonthsPast({ ...known, months: -rounded });
  }

  points.push({
    label: words.ready.status,
    text: project.gujrera_status ? sentence(asFiled(project.gujrera_status, words)) : words.ready.statusUnknown,
    sources: [records],
  });
  const delivery = payload.checks.find((check) => check.check_id === "D");
  if (delivery) {
    points.push({
      label: delivery.name,
      text: delivery.state === "scored"
        ? found(delivery)
        : words.ready.notScoredBecause({ reason: sentence(gapReason(delivery, words)) }),
      sources: checkSources(delivery, payload, words),
    });
  }
  for (const step of payload.grading_steps.filter((item) => item.check_id === "D" && item.status !== "missing")) {
    points.push({ label: step.label, text: sentence(step.finding), sources: stepSources(step, payload, words) });
  }
  return { lead: { text: lead, sources: [records] }, points };
}

/** Details a buyer would expect that the stored record does not hold. */
export function absentFacts({ project, facts }: GradePayload): (keyof Words["ready"]["absent"])[] {
  const absent = {
    registration: !project.rera_registration,
    builder: !project.promoter_name,
    completion: !project.rera_completion_date,
    units: project.total_units === null,
    booked: facts?.booked_units == null,
    carpet: !facts?.unit_carpet_sqft,
    price: !facts?.price,
  };
  return (Object.keys(absent) as (keyof typeof absent)[]).filter((fact) => absent[fact]);
}

function missing(payload: GradePayload, words: Words): Pick<Answer, "lead" | "points"> {
  const { project } = payload;
  const records = recordSource(payload, words);
  const points: AnswerPoint[] = orderedChecks(payload)
    .filter((check) => check.state !== "scored" || check.reason)
    .map((check) => ({
      label: check.state === "scored" ? words.ready.checkPartly({ check: check.name }) : check.name,
      text: sentence(gapReason(check, words)),
      sources: checkSources(check, payload, words),
    }));
  for (const step of payload.grading_steps.filter((item) => item.status === "missing")) {
    points.push({ label: step.label, text: sentence(step.finding), sources: stepSources(step, payload, words) });
  }
  const absent = absentFacts(payload);
  if (absent.length > 0) {
    points.push({ label: words.ready.notOnRecord, text: sentence(words.common.list(absent.map((fact) => words.ready.absent[fact]))), sources: [records] });
  }
  return {
    lead: {
      text: points.length > 0
        ? words.ready.gaps({ project: project.name })
        : words.ready.noGaps({ project: project.name }),
      sources: [gradeSource(payload, words)],
    },
    points,
  };
}

function askBuilder(payload: GradePayload, words: Words): Pick<Answer, "lead" | "points" | "close"> {
  const { project, facts } = payload;
  const records = recordSource(payload, words);
  const points: AnswerPoint[] = [];
  const covered = new Set<CheckCode>();

  if (project.rera_completion_date) {
    covered.add("D");
    points.push({
      label: words.ready.possession,
      text: words.ready.possessionAsk({ date: formatDate(project.rera_completion_date, words) }),
      sources: [records],
    });
  }
  for (const step of payload.grading_steps.filter((item) => item.status === "warn")) {
    points.push({
      label: step.label,
      text: words.ready.warningAsk({ finding: sentence(step.finding) }),
      sources: stepSources(step, payload, words),
    });
  }
  if (facts?.price) {
    covered.add("P");
    points.push({
      label: words.ready.price,
      text: words.ready.priceAsk({ price: `₹${formatNumber(facts.price.per_sqft)}` }),
      sources: [{ ...records, dated: words.ready.priceAsOf({ date: formatDate(facts.price.as_of, words) }) }],
    });
  }
  for (const check of orderedChecks(payload)) {
    // The paper that would fill the gap. Location is left out: it is not the builder's to answer.
    if (check.state === "scored" || check.check_id === "X" || covered.has(check.check_id)) continue;
    points.push({
      label: check.name,
      text: words.ready.couldNotScore[check.check_id],
      sources: checkSources(check, payload, words),
    });
  }
  return {
    lead: {
      text: points.length > 0
        ? words.ready.builderLead({ project: project.name })
        : words.ready.builderNothing({ project: project.name }),
      sources: [gradeSource(payload, words)],
    },
    points,
    close: words.common.noAdvice,
  };
}

/** One check in the record's own words, with its caution and sources. */
export function explainCheck(checkId: CheckCode, payload: GradePayload, words: Words): Answer | null {
  const check = payload.checks.find((item) => item.check_id === checkId);
  if (!check) return null;
  const { project } = payload;
  const scored = payload.display_mode !== "not_graded" && check.state === "scored" && check.score !== null;
  const text = scored ? found(check) : sentence(gapReason(check, words));
  return {
    question: "check", projectId: project.project_id, projectName: project.name, gradeId: payload.methodology.grade_id, points: [],
    lead: { label: scored ? words.ready.checkScore({ check: check.name, score: Math.round(check.score!) }) : check.name, text, sources: checkSources(check, payload, words) },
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

export function buildAnswer(question: QuestionId, payload: GradePayload, words: Words): Answer {
  return {
    question,
    projectId: payload.project.project_id,
    projectName: payload.project.name,
    gradeId: payload.methodology.grade_id,
    ...BUILDERS[question](payload, words),
  };
}

/** Stable text for one source, used for display and to spot repeats. */
export function sourceText(source: AnswerSource): string {
  return source.dated ? `${source.name}, ${source.dated}` : source.name;
}
