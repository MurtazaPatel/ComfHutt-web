import { expect, it } from "vitest";
import { effortFor, type Effort } from "./effort";

it("takes the nearest level that is on, the lower one first, as the server does", () => {
  const all: Effort[] = ["instant", "medium", "high"];
  // The same table as in the server's own test (test/admin/controls.test.ts): which are on, and what each wish becomes.
  const table: [string, (Effort | null)[]][] = [["111", all], ["110", ["instant", "medium", "medium"]], ["101", ["instant", "instant", "high"]], ["100", ["instant", "instant", "instant"]],
    ["011", ["medium", "medium", "high"]], ["010", ["medium", "medium", "medium"]], ["001", ["high", "high", "high"]], ["000", [null, null, null]]];
  for (const [on, want] of table) expect(all.map((wish) => effortFor(wish, { instant: on[0] === "1", medium: on[1] === "1", high: on[2] === "1" })), on).toEqual(want);
  expect(effortFor("high", null)).toBe("high");
});
