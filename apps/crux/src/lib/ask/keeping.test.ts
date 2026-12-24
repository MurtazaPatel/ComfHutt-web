import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockGradePayload } from "@/lib/fg1/factories";
import { nextQuestions } from "./answers";
import { buildChecklist, mergeChecklist, progress } from "./checklist";
import { buildComparison } from "./compare";
import { handOff, takeHandoff } from "./handoff";
import { createBrowserStore, MAX_SAVED } from "./kept";
import { clearPending, peekPending, setPending, takePending } from "./pending";
import { refFrom } from "./project-ref";
import { dismissNudge, getVisit, recordProject, resetVisit } from "./visit";
import { en } from "./words/en";

const project = (id: string) => ({ id, name: `DEMO ${id}`, builder: null, area: null });
const payload = createMockGradePayload();

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetVisit();
  vi.useRealTimers();
});

describe("what is kept on the device", () => {
  it("keeps projects per person, without repeats, and never a grade", async () => {
    const store = createBrowserStore("a");
    expect(await store.save([refFrom(payload)])).toBe(true);
    expect(await store.save([refFrom(payload)])).toBe(true);
    expect(store.get().projects).toHaveLength(1);
    expect(createBrowserStore("b").get().projects).toHaveLength(0);
    expect(localStorage.getItem("crux-kept:v1:a")).not.toMatch(/grade|score/);
    expect(await store.remove(payload.project.project_id)).toBe(true);
    expect(store.get().projects).toHaveLength(0);
  });

  it("reports a refused write instead of pretending it was kept", async () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("full"); });
    expect(await createBrowserStore("a").save([project("1")])).toBe(false);
    spy.mockRestore();
    const store = createBrowserStore("a");
    await store.save(Array.from({ length: MAX_SAVED }, (_, i) => project(String(i + 1))));
    expect(await store.save([project("999")])).toBe(false);
  });

  it.each(["not json", "[]", '{"projects":[{"id":"../x","name":"y"}],"checklists":{"1":5}}'])("reads damaged storage as empty: %s", (raw) => {
    localStorage.setItem("crux-kept:v1:a", raw);
    expect(createBrowserStore("a").get()).toEqual({ projects: [], checklists: {} });
  });
});

describe("the tap that waits for sign-in", () => {
  it("is used once and expires", () => {
    setPending({ action: "save", projects: [project("1")] });
    expect(takePending()).toEqual({ action: "save", projects: [project("1")] });
    expect(takePending()).toBeNull();
    vi.useFakeTimers();
    setPending({ action: "compare", projects: [project("1")] });
    vi.advanceTimersByTime(31 * 60_000);
    expect(peekPending()).toBeNull();
    clearPending();
  });
});

describe("the visit", () => {
  it("raises the suggestion at the second different project only, and a reload does not repeat it", () => {
    recordProject({ ...project("1"), outcome: "Grade B" });
    recordProject({ ...project("1"), outcome: "Grade B" });
    expect(getVisit().nudge).toBe("waiting");
    recordProject({ ...project("2"), outcome: "Not graded yet" });
    expect(getVisit().nudge).toBe("showing");
    resetVisit();
    expect(getVisit()).toMatchObject({ nudge: "done", projects: [{ id: "2" }, { id: "1" }] });
    dismissNudge();
    recordProject({ ...project("3"), outcome: "Scorecard" });
    expect(getVisit().nudge).toBe("done");
  });
});

describe("the hand-off from the landing page", () => {
  it("is read once, goes stale and is never stored", () => {
    handOff({ text: "private words" });
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain("private");
    expect(takeHandoff()).toEqual({ text: "private words" });
    expect(takeHandoff()).toBeNull();
    vi.useFakeTimers();
    handOff({ text: "x" });
    vi.advanceTimersByTime(11_000);
    expect(takeHandoff()).toBeNull();
  });
});

describe("the checklist", () => {
  it("keeps ticks and notes when the record changes, and drops only untouched old questions", () => {
    const fresh = buildChecklist(payload, en, en);
    expect(fresh.length).toBeGreaterThan(0);
    expect(new Set(fresh.map((item) => item.key)).size).toBe(fresh.length);
    const old = { group: "ask" as const, label: "Old", text: "Old", done: false, note: "" };
    const merged = mergeChecklist([{ ...fresh[0]!, done: true, note: "yes" }, { ...old, key: "a" }, { ...old, key: "b", note: "keep" }], fresh);
    expect(merged[0]).toMatchObject({ done: true, note: "yes" });
    expect(merged.map((item) => item.key)).not.toContain("a");
    expect(merged.at(-1)?.key).toBe("b");
    expect(progress(merged, en).done).toBe(1);
  });
});

describe("comparing", () => {
  it("shows a missing score as not scored with its reason, never as zero", () => {
    const missing = createMockGradePayload({ checks: payload.checks.map((check) => ({ ...check, state: "not_assessed" as const, score: null, reason: "DEMO reason" })) });
    const { checks, result } = buildComparison([payload, missing], en);
    expect(checks).toHaveLength(7);
    for (const row of checks) expect(row.cells[1]).toEqual({ text: "Not scored", detail: "DEMO reason", scored: false });
    expect(result[1]!.cells[1]!.text).toBe("0 of 7");
    expect(buildComparison([createMockGradePayload({ checks: [] })], en).checks.every((row) => row.cells[0]!.text === "Not scored")).toBe(true);
  });
});

describe("follow-up questions", () => {
  it("moves asked ones to the end and hides none", () => {
    const all = nextQuestions(payload, []);
    const after = nextQuestions(payload, [all[0]!]);
    expect([...after].sort()).toEqual([...all].sort());
    expect(after[0]).not.toBe(all[0]);
  });
});
