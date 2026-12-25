import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockGradePayload } from "@/lib/fg1/factories";
import type { ChecklistItem } from "./checklist";
import { builtPct, changesSince, lastVisitsFor, nextStep, settleVisits, snapshot } from "./last-visit";
import { needChoice } from "./starts";

const base = createMockGradePayload();
const point = (id: string, strength: 1 | 2 | 3) => ({ id, check_id: "D" as const, tone: "look_closer" as const, strength, saw: "DEMO", why: "DEMO", ask_crux: "DEMO?", ask_builder: null, suits: [] });
const record = (id = "1", over = {}) => ({ ...base, project: { ...base.project, project_id: id, name: `DEMO private name ${id}` }, starting_points: [point("a", 3), point("b", 2)], ...over });
const built = (pct: number) => ({ grading_steps: [{ check_id: "D" as const, label: "DEMO", finding: `${pct}% built, 4 months left to the RERA date`, status: "ok" as const }] });
const KEY = "crux-last:device";

describe("the last visit", () => {
  beforeEach(() => { localStorage.clear(); needChoice.forget(); });

  it("keeps figures and no names, newest first, at most ten", () => {
    const visits = lastVisitsFor(null);
    for (let id = 1; id <= 12; id += 1) visits.remember(record(String(id)));
    visits.remember(record("5"));
    expect(visits.get().map((item) => item.id)).toEqual(["5", "12", "11", "10", "9", "8", "7", "6", "4", "3"]);
    expect(localStorage.getItem(KEY)).not.toContain("private");
    expect(visits.get()).toBe(visits.get());
  });

  it("goes with the person who signs in, and leaves the device when they sign out", () => {
    lastVisitsFor(null).remember(record("1"));
    settleVisits("user_a");
    expect(lastVisitsFor(null).get()).toEqual([]);
    expect(lastVisitsFor("user_a").get().map((item) => item.id)).toEqual(["1"]);
    settleVisits("user_b");
    expect(lastVisitsFor("user_b").get()).toEqual([]);
    expect(Object.keys(localStorage).filter((key) => key.startsWith("crux-last:"))).toEqual([]);
    lastVisitsFor("user_b").remember(record("2"));
    lastVisitsFor(null).remember(record("3"));
    settleVisits(null);
    expect(lastVisitsFor("user_b").get()).toEqual([]);
    expect(lastVisitsFor(null).get().map((item) => item.id)).toEqual(["3"]);
  });

  it("is apart for each account, and forgetting one leaves the others", () => {
    lastVisitsFor(null).remember(record("1"));
    lastVisitsFor("user_a").remember(record("2"));
    expect(lastVisitsFor("user_b").get()).toEqual([]);
    expect(lastVisitsFor("user_a").get().map((item) => item.id)).toEqual(["2"]);
    lastVisitsFor("user_a").forget();
    expect(lastVisitsFor("user_a").get()).toEqual([]);
    expect(lastVisitsFor(null).get()).toHaveLength(1);
    expect(Object.keys(localStorage)).toEqual([KEY]);
  });

  it("trusts nothing it reads back, drops what is old, and works when storage is blocked", () => {
    const visits = lastVisitsFor(null);
    const good = snapshot(record(), new Date().toISOString());
    for (const stored of ["nonsense", "{}", JSON.stringify([{ ...good, id: "../x" }, null, { ...good, at: "2020-01-01" }])]) {
      localStorage.setItem(KEY, stored);
      expect(visits.get()).toEqual([]);
    }
    localStorage.setItem(KEY, JSON.stringify([{ ...good, letter: "<b>", scores: { L: "x", D: 5, Q: 4 } }]));
    expect(visits.get()[0]).toMatchObject({ letter: null, scores: { D: 5 } });
    const blocked = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(() => visits.remember(record())).not.toThrow();
    expect(visits.get()).toEqual([]);
    blocked.mockRestore();
  });

  it("says what really changed, and nothing when only the date is new", () => {
    const before = snapshot(record("1", built(72)), "2026-10-01T00:00:00Z");
    expect(changesSince(before, record("1", { ...built(72), graded_at: "2026-12-01T00:00:00Z" }))).toEqual([]);
    expect(changesSince(before, record("2", built(90)))).toEqual([]);
    const checks = base.checks.map((check) => (check.check_id === "L" ? { ...check, score: 12 } : check));
    const from = Math.round(base.checks.find((check) => check.check_id === "L")!.score!);
    expect(changesSince(before, record("1", { ...built(79), grade_letter: "A", checks }))).toEqual([
      { kind: "grade", from: "B+", to: "A" }, { kind: "progress", from: 72, to: 79 }, { kind: "check", check: "L", from, to: 12 },
    ]);
    expect(builtPct(record("1", built(140)))).toBeNull();
    expect(builtPct(record())).toBeNull();
  });

  it("names one next step", () => {
    const item = (key: string, done: boolean): ChecklistItem => ({ key, group: "ask", label: key, text: key, done, note: "" });
    const visits = lastVisitsFor(null);
    visits.remember(record());
    expect(nextStep(record(), visits.get()[0]!, [item("q", false)])).toMatchObject({ kind: "start", point: { id: "a" } });
    visits.discussed("1", "a");
    expect(nextStep(record(), visits.get()[0]!, [])).toMatchObject({ point: { id: "b" } });
    visits.remember(record());
    visits.discussed("1", "b");
    expect(visits.get()[0]!.discussed).toEqual(["a", "b"]);
    expect(nextStep(record(), visits.get()[0]!, [item("p", false)])).toMatchObject({ kind: "question", item: { key: "p" } });
    expect(nextStep(record(), null, [item("p", true), item("q", false)])).toMatchObject({ kind: "question", item: { key: "q" } });
    expect(nextStep(record(), visits.get()[0]!, [item("p", true)])).toBeNull();
  });
});
