import { describe, expect, it } from "vitest";
import { createMockGradePayload, createMockIndexRow, createMockPublicIndex } from "./factories";
import {
  applyScorecardRulesToGrade,
  applyScorecardRulesToIndex,
  applyScorecardRulesToPayload,
  SCORECARD_SUNSET_MS,
} from "./sunset";
import { parseGradeResponse } from "./validation";

describe("D-34 scorecard defence in depth", () => {
  const scorecardPayload = createMockGradePayload({
    display_mode: "scorecard",
    grade_letter: null,
    overall: {
      band: null,
      score: 67,
      output_level: "partial",
      summary: "DEMO ONLY — synthetic test data",
      confidence: 0.4,
    },
  });

  it("keeps scorecards live only through the sunset and while the index flag is on", () => {
    const before = applyScorecardRulesToPayload(scorecardPayload, true, SCORECARD_SUNSET_MS);
    expect(before.display_mode).toBe("scorecard");
    const after = applyScorecardRulesToPayload(scorecardPayload, true, SCORECARD_SUNSET_MS + 1);
    expect(after.display_mode).toBe("not_graded");
    expect(after.public_status).toBe("not_graded_yet");
    expect(after.overall.score).toBe(67);
    expect(after.checks).toEqual(scorecardPayload.checks);
    expect(applyScorecardRulesToPayload(scorecardPayload, false, SCORECARD_SUNSET_MS).display_mode).toBe("not_graded");
  });

  it("filters scorecard index rows without touching lettered scores", () => {
    const index = createMockPublicIndex([
      createMockIndexRow({ id: "1", m: "lettered", g: "A" }),
      createMockIndexRow({ id: "2", m: "scorecard", g: null }),
    ]);
    const result = applyScorecardRulesToIndex(index, SCORECARD_SUNSET_MS + 1);
    expect(result.scorecard_live).toBe(false);
    expect(result.rows.map((row) => row.m)).toEqual(["lettered", "not_graded"]);
    expect(result.rows[0]?.g).toBe("A");
    expect(result.rows[1]?.g).toBeNull();
  });

  it("turns a graded scorecard envelope into not_graded with its payload intact", () => {
    const grade = parseGradeResponse({ status: "graded", display_mode: "scorecard", payload: scorecardPayload });
    const result = applyScorecardRulesToGrade(grade, true, SCORECARD_SUNSET_MS + 1);
    expect(result.status).toBe("not_graded");
    expect(result.status === "not_graded" && result.reason_code).toBe("scorecard_sunset");
    expect(result.payload.overall.score).toBe(67);
  });
});
