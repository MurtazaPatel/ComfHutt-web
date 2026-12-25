import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { createMockIndexRow } from "./factories";
import {
  createProjectSearch,
  filterByChip,
  getVisibleChips,
  normalizeSearchText,
  pickSurprise,
} from "./search";
import type { PublicIndexRow } from "./types";

const rows: PublicIndexRow[] = [
  createMockIndexRow({ id: "833", n: "Shivalik Shilp", b: "Shivalik Group", a: "Ambawadi", d: "Ahmedabad", w: 2 }),
  createMockIndexRow({ id: "24513", n: "VEDANT VILAASA", b: "Vedant Builders", a: "Shela", d: "Ahmedabad", w: 1 }),
  createMockIndexRow({ id: "6406", n: "Metro Heights", b: "North Star Constructions", a: "Gota", d: "Gandhinagar", w: 5 }),
];

describe("client project search", () => {
  it("normalizes and matches name, builder, area, district and id", () => {
    const search = createProjectSearch(rows);
    expect(normalizeSearchText("  VÉDANT   VILAASA ")).toBe("vedant vilaasa");
    expect(search.search("shivalik")[0]?.id).toBe("833");
    expect(search.search("north star")[0]?.id).toBe("6406");
    expect(search.search("shela")[0]?.id).toBe("24513");
    expect(search.search("gandhinagar")[0]?.id).toBe("6406");
    expect(search.search("24513")[0]?.id).toBe("24513");
    expect(search.search("shvlk")[0]?.id).toBe("833");
    expect(search.search("not present anywhere")).toEqual([]);
  });

  it("searches 5,000 precomputed rows within the client budget", () => {
    const many = Array.from({ length: 5_000 }, (_, index) =>
      createMockIndexRow({
        id: String(index + 1),
        n: `DEMO ONLY Project ${index}`,
        a: index === 4_999 ? "Shela" : `Area ${index % 50}`,
      }),
    );
    const search = createProjectSearch(many);
    const started = performance.now();
    const result = search.search("project 4999");
    const elapsed = performance.now() - started;
    expect(result[0]?.id).toBe("5000");
    expect(elapsed).toBeLessThan(100);
  });
});

describe("showcase chips and Surprise me", () => {
  it("uses exact tag mappings, excludes not_graded and hides empty chips", () => {
    const sample = [
      createMockIndexRow({ id: "1", t: ["top_grade"], m: "lettered" }),
      createMockIndexRow({ id: "2", t: ["top_grade", "near_metro"], m: "not_graded", g: null }),
      createMockIndexRow({ id: "3", t: ["good_price"], m: "scorecard", g: null }),
    ];
    expect(filterByChip(sample, "top_grade").map((row) => row.id)).toEqual(["1"]);
    expect(filterByChip(sample, "behind_schedule")).toEqual([]);
    expect(getVisibleChips(sample).map((chip) => chip.id)).toEqual(["top_grade", "good_price"]);
  });

  it("picks lettered before scorecard, uses weights, and never falls back to not_graded", () => {
    const lettered = createMockIndexRow({ id: "1", m: "lettered", w: 1 });
    const scorecard = createMockIndexRow({ id: "2", m: "scorecard", g: null, w: 100 });
    const notGraded = createMockIndexRow({ id: "3", m: "not_graded", g: null, w: 1_000 });
    expect(pickSurprise([scorecard, lettered, notGraded], { rng: () => 0.99 })?.id).toBe("1");
    expect(pickSurprise([scorecard, notGraded], { rng: () => 0.5 })?.id).toBe("2");
    expect(pickSurprise([notGraded])).toBeNull();
    expect(pickSurprise([])).toBeNull();
  });
});
