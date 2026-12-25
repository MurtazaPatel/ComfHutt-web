import { describe, expect, it } from "vitest";
import { createMockGradePayload } from "@/lib/fg1/factories";
import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import { buildAnswer } from "./answers";
import { buildComparison } from "./compare";
import { gradeText, isTrial, markTrial } from "./trial";
import { en } from "./words/en";
import { gu } from "./words/gu";

const base = createMockGradePayload();
const record = (id: string) => createMockGradePayload({ project: { ...base.project, project_id: id }, overall: { ...base.overall, output_level: "full" } });

describe("final grades of the launch projects", () => {
  it.each(LAUNCH_PROJECTS.map((project) => project.id))("shows %s as final everywhere, in both languages", (id) => {
    for (const words of [en, gu]) {
      const before = record(id);
      const shown = markTrial(before, words);
      expect(isTrial(id)).toBe(false);
      expect(shown).toBe(before);
      expect(gradeText(id, "B+", words)).toBe(words.result.grade({ letter: "B+" }));
      const { result, checks } = buildComparison([shown], words);
      expect(result[0]!.cells[0]!.text).toBe(words.result.grade({ letter: before.grade_letter! }));
      expect(JSON.stringify([buildAnswer("why", shown, words).lead, result, checks])).not.toContain(words.trial.note);
    }
  });
});
