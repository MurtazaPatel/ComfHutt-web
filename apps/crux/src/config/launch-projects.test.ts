import { describe, expect, it } from "vitest";
import { homeChips } from "@/components/ask/chat-parts";
import { createMockIndexRow } from "@/lib/fg1/factories";
import { indiaDay, inTurn, LAUNCH_PROJECTS, SUGGESTED } from "./launch-projects";

const row = (id: string) => createMockIndexRow({ id, n: `DEMO ${id}`, a: null, t: [] });
const names = (ids: readonly string[], day: number) => homeChips(ids.map(row), day).map((chip) => ("row" in chip ? chip.row.id : null));
const ALL = LAUNCH_PROJECTS.map(({ id }) => id);

describe("the names on the chat home", () => {
  it("names every graded project every day, and never one the index does not have", () => {
    for (const day of [0, 1, 20_000]) {
      expect([...names(ALL, day)].sort()).toEqual([...ALL].sort());
      expect([...names(ALL.slice(0, 2), day)].sort()).toEqual(ALL.slice(0, 2).sort());
    }
    expect(names([], 3)).toEqual([]);
  });

  it("shows no more than fit, and gives every project the same number of days and the same number of first places", () => {
    const shown = new Map<string | null, number>(), first = new Map<string | null, number>();
    for (let day = 20_000; day < 20_000 + ALL.length; day += 1) {
      const today = names(ALL, day);
      expect(new Set(today).size).toBe(SUGGESTED);
      for (const id of today) shown.set(id, (shown.get(id) ?? 0) + 1);
      first.set(today[0]!, (first.get(today[0]!) ?? 0) + 1);
    }
    expect([...shown.values()]).toEqual(ALL.map(() => SUGGESTED));
    expect([...first.values()]).toEqual(ALL.map(() => 1));
  });

  it("takes turns whatever the letters are, and changes at midnight in India", () => {
    expect(inTurn(["a", "b", "c", "d", "e"], 6)).toEqual(["b", "c", "d", "e", "a"]);
    expect(indiaDay(Date.parse("2026-12-27T00:00:00+05:30")) - indiaDay(Date.parse("2026-12-26T23:59:59+05:30"))).toBe(1);
  });
});
