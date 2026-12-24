import { describe, expect, it } from "vitest";
import { createMockGradePayload } from "@/lib/fg1/factories";
import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import { buildAnswer } from "./answers";
import { buildComparison } from "./compare";
import { gradeText, isTrial, markTrial } from "./trial";
import { en } from "./words/en";

const base = createMockGradePayload();
const record = (id: string) => createMockGradePayload({ project: { ...base.project, project_id: id }, overall: { ...base.overall, output_level: "full" } });

describe("trial grades of the launch projects", () => {
  it.each(LAUNCH_PROJECTS.map((project) => project.id))("marks every place %s shows a result", (id) => {
    const shown = markTrial(record(id), en);
    expect(isTrial(id)).toBe(true);
    expect(gradeText(id, "B+", en)).toBe("Grade B+, test data");
    expect(shown.overall.summary.startsWith(en.trial.note)).toBe(true);
    expect(shown.overall.output_level).toBe("provisional");
    expect(shown.checks.find((check) => check.check_id === "Z")?.headline).toMatch(/^Test figure, not final/);
    expect(JSON.stringify(buildAnswer("why", shown, en).lead)).toContain(en.trial.note);
    const { result, checks } = buildComparison([shown], en);
    expect(result[0]!.cells[0]!.text).toBe("Grade B+, test data");
    expect(checks.at(-1)!.cells[0]!.detail).toMatch(/^Test figure, not final/);
  });

  it("changes no figure, is safe twice, and leaves other projects alone", () => {
    const before = record("13413");
    const shown = markTrial(before, en);
    expect(shown.checks.map((check) => check.score)).toEqual(before.checks.map((check) => check.score));
    expect(shown.grade_letter).toBe(before.grade_letter);
    expect(markTrial(shown, en)).toBe(shown);
    const other = record("999");
    expect(markTrial(other, en)).toBe(other);
    expect(gradeText("999", "A", en)).toBe("Grade A");
  });
});
