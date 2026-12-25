import { describe, expect, it } from "vitest";
import { createMockGradePayload } from "@/lib/fg1/factories";
import type { GradePayload } from "@/lib/fg1/types";
import { buildAnswer, questionsFor, type Answer, type QuestionId } from "./answers";
import { en } from "./words/en";

const ALL: QuestionId[] = ["why", "on_time", "missing", "ask_builder"];
const words = (answer: Answer) =>
  [answer.lead.text, ...answer.points.flatMap((point) => [point.label ?? "", point.text]), answer.close ?? ""].join(" ");

function notGraded(): GradePayload {
  return createMockGradePayload({
    public_status: "not_graded_yet",
    display_mode: "not_graded",
    grade_letter: null,
    not_graded_reason: "DEMO ONLY reason",
    overall: { band: null, score: null, output_level: "partial", summary: "DEMO ONLY", confidence: 0 },
  });
}

describe("suggested answers", () => {
  it.each(ALL)("gives every statement in %s a source and a date", (question) => {
    const answer = buildAnswer(question, createMockGradePayload(), en);
    for (const point of [answer.lead, ...answer.points]) {
      expect(point.sources.length).toBeGreaterThan(0);
      for (const source of point.sources) {
        expect(source.name).not.toBe("");
        expect(source.dated).toMatch(/\d{4}$/);
      }
    }
  });

  it("repeats the stored letter and scores exactly", () => {
    const payload = createMockGradePayload();
    const answer = buildAnswer("why", payload, en);
    expect(answer.lead.text).toContain("a stored grade of B+.");
    expect(answer.points.map((point) => point.label)).toContain("Legal record, 70 of 100");
  });

  it("carries the caution of a scored check into why and missing", () => {
    const payload = createMockGradePayload();
    const caution = "The score is a neutral starting point, not a result, good or bad.";
    payload.checks = payload.checks.map((check) => (check.check_id === "B" ? { ...check, state: "scored", score: 50, reason: caution } : check));
    expect(words(buildAnswer("why", payload, en))).toContain(caution);
    const gap = buildAnswer("missing", payload, en).points.find((point) => point.label?.endsWith(", partly checked"));
    expect(gap?.text).toBe(caution);
  });

  it.each(ALL)("never shows a letter or score for a project that is not graded (%s)", (question) => {
    const payload = notGraded();
    const text = words(buildAnswer(question, payload, en));
    expect(text).not.toMatch(/stored grade of|\bB\+/);
    if (question !== "why") expect(text).not.toMatch(/of 100/);
  });

  it("does not offer 'Why this grade?' when there is no grade", () => {
    expect(questionsFor(notGraded())).toEqual(["on_time", "missing", "ask_builder"]);
  });

  it("says a missing completion date isn't in the records instead of estimating one", () => {
    const payload = createMockGradePayload();
    payload.project.rera_completion_date = null;
    const answer = buildAnswer("on_time", payload, en);
    expect(answer.lead.text).toContain("isn’t in the records CRUX reads");
    expect(answer.lead.text).not.toMatch(/month|\d/);
  });

  it.each([[12, "was 12 months away"], [-1, "was 1 month past"], [0, "was about due"]])(
    "reads the stored months to the RERA date (%s)", (months, expected) => {
      const payload = createMockGradePayload();
      payload.facts!.months_to_rera_date = months;
      expect(buildAnswer("on_time", payload, en).lead.text).toContain(expected);
    });

  it("falls back to the stored dates when the months are absent", () => {
    const payload = createMockGradePayload();
    delete payload.facts;
    expect(buildAnswer("on_time", payload, en).lead.text).toContain("had not passed yet");
    payload.project.rera_completion_date = "2020-01-01";
    expect(buildAnswer("on_time", payload, en).lead.text).toContain("had already passed");
  });

  it("lists unscored checks, missing steps and absent facts as gaps", () => {
    const payload = createMockGradePayload();
    Object.assign(payload.checks[6]!, { state: "coming_soon", score: null, reason: "DEMO ONLY land gap", sources: [] });
    payload.grading_steps.push({ check_id: "D", label: "DEMO step", finding: "cost figures not on record", status: "missing" });
    payload.facts!.price = null;
    const text = words(buildAnswer("missing", payload, en));
    expect(text).toContain("DEMO ONLY land gap.");
    expect(text).toContain("cost figures not on record.");
    expect(text).toContain("recent price");
  });

  it("turns warnings into questions and closes without advice", () => {
    const payload = createMockGradePayload();
    payload.grading_steps.push({ check_id: "C", label: "DEMO filings", finding: "latest quarter late", status: "warn" });
    const answer = buildAnswer("ask_builder", payload, en);
    expect(words(answer)).toContain("latest quarter late. Ask the builder to explain this");
    expect(answer.close).toBe(en.common.noAdvice);
  });

  it("drops a source link that is not http", () => {
    const payload = createMockGradePayload();
    payload.checks[0]!.sources[0]!.url = "javascript:alert(1)";
    expect(buildAnswer("why", payload, en).points[0]!.sources[0]!.url).toBeNull();
  });
});
