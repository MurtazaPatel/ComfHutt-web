import { beforeEach, describe, expect, it, vi } from "vitest";
import { indiaDay, LAUNCH_PROJECTS } from "@/config/launch-projects";
import { createMockGradePayload } from "@/lib/fg1/factories";
import type { ServerGradeResult } from "@/lib/fg1-server";
import { readHome } from "./home";

const results = new Map<string, ServerGradeResult>();
vi.mock("@/lib/fg1-server", () => ({ fetchPublicGrade: async (id: string) => results.get(id) ?? { kind: "unavailable" } }));

const base = createMockGradePayload();
const payload = (id: string) => ({
  ...base, project: { ...base.project, project_id: id, name: `DEMO ${id}` },
  starting_points: [{ id: "a", check_id: "D" as const, tone: "look_closer" as const, strength: 3 as const, saw: "DEMO", why: "DEMO", ask_crux: "DEMO?", ask_builder: null, suits: [] }],
});
const [first, second] = LAUNCH_PROJECTS;

describe("what the chat home shows before the browser has read anything", () => {
  beforeEach(() => results.clear());

  it("names the projects that could be read, with one starting point each, and never a letter", async () => {
    results.set(first.id, { kind: "graded", payload: payload(first.id) });
    results.set(second.id, { kind: "not_graded", payload: { ...payload(second.id), display_mode: "not_graded", grade_letter: null }, reason: "DEMO" });
    const home = await readHome("en");
    expect(home?.projects).toEqual([{ id: first.id, label: first.label, name: `DEMO ${first.id}` }, { id: second.id, label: second.label, name: `DEMO ${second.id}` }]);
    expect(home?.starts.map((start) => start.projectId)).toEqual([first.id]);
    expect(JSON.stringify(home)).not.toMatch(/grade_letter|composite/);
  });

  it("sends every project along, says for which day, and lets equally strong starting points take turns", async () => {
    for (const { id } of LAUNCH_PROJECTS) results.set(id, { kind: "graded", payload: payload(id) });
    const seen = new Set<string>();
    vi.useFakeTimers();
    try {
      for (let day = 0; day < LAUNCH_PROJECTS.length; day += 1) {
        vi.setSystemTime(Date.UTC(2027, 0, 1 + day, 12));
        const home = await readHome("en");
        expect(home?.day).toBe(indiaDay());
        expect(home?.projects.map(({ id }) => id)).toEqual(LAUNCH_PROJECTS.map(({ id }) => id));
        expect(home?.starts).toHaveLength(3);
        home?.starts.forEach((start) => seen.add(start.projectId));
      }
    } finally {
      vi.useRealTimers();
    }
    expect(seen.size).toBe(LAUNCH_PROJECTS.length);
  });

  it("leaves out a hidden project, and gives nothing when no record can be read", async () => {
    results.set(first.id, { kind: "suppressed", reason: "DEMO" });
    expect(await readHome("en")).toBeNull();
  });
});
