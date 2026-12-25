import { describe, expect, it } from "vitest";
import { createMockGradePayload } from "@/lib/fg1/factories";
import { parseGradePayload } from "@/lib/fg1/validation";
import type { GradePayload, StartingPoint } from "@/lib/fg1/types";
import { homeStarts, leadAndRest, orderPoints } from "./starts";

const point = (id: string, over: Partial<StartingPoint> = {}): StartingPoint => ({
  id, check_id: "D", tone: "look_closer", strength: 2, saw: `DEMO saw ${id}`, why: "DEMO why", ask_crux: "DEMO ask?", ask_builder: null, suits: [], ...over,
});
const with_ = (points: unknown, over: Partial<GradePayload> = {}) => parseGradePayload({ ...createMockGradePayload(), ...over, contracts_version: "2.1.7", starting_points: points });

describe("where to start", () => {
  it("puts points that suit the reader first and keeps the stored order otherwise", () => {
    const points = [point("a"), point("b", { suits: ["renting"] }), point("c"), point("d", { suits: ["renting"] })];
    expect(orderPoints(points, null).map(({ id }) => id)).toEqual(["a", "b", "c"]);
    expect(orderPoints(points, "renting").map(({ id }) => id)).toEqual(["b", "d", "a"]);
  });
  it("leads with the first sentence, and does not stop inside a figure", () => {
    expect(leadAndRest("DEMO strips are 3.00 m and 1.50 m wide. They stay open.")).toEqual(["DEMO strips are 3.00 m and 1.50 m wide.", "They stay open."]);
    expect(leadAndRest("DEMO only one.")).toEqual(["DEMO only one.", ""]);
  });
  it("drops a broken point without losing the grade, and keeps at most five", () => {
    const payload = with_([point("a"), { id: "x" }, null, { ...point("b"), tone: "alarm" }, ...["c", "d", "e", "f", "g"].map((id) => point(id))]);
    expect(payload.starting_points?.map(({ id }) => id)).toEqual(["a", "c", "d", "e", "f"]);
    expect(payload.grade_letter).toBe("B+");
    expect(with_("nonsense").starting_points).toEqual([]);
    expect(createMockGradePayload().starting_points).toBeUndefined();
  });
  it("suggests one start for each graded project, strongest first, never one without a grade", () => {
    const project = (project_id: string) => ({ ...createMockGradePayload().project, project_id, name: `DEMO ${project_id}` });
    const starts = homeStarts([
      with_([point("a", { strength: 1 }), point("b")], { project: project("1") }),
      with_([point("c", { strength: 3 })], { project: project("2") }),
      { ...createMockGradePayload(), project: project("3"), display_mode: "not_graded", starting_points: [point("z", { strength: 3 })] },
    ]);
    expect(starts.map(({ projectId, point: { id } }) => [projectId, id])).toEqual([["2", "c"], ["1", "a"]]);
  });
});
