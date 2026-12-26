import { describe, expect, it } from "vitest";
import { labelOf, layOut, type Line } from "./answer-format";
import { answerText } from "./answer-text";
import type { AgentStatement } from "./agent";
import { en } from "./words/en";

const line = (over: Partial<Line> = {}): Line => ({ kind: "record", section: null, format: "text", projectId: null, sources: [], table: null, ...over });
const said = (text: string, over: Partial<AgentStatement> = {}): AgentStatement => ({ ...line(), label: null, text, web: [], ...over });

const LONG = [
  line({ section: "answer", projectId: "1" }), line({ section: "answer", kind: "general" }), line({ section: "record", format: "bullet", projectId: "1" }), line({ section: "record", format: "bullet", projectId: "2" }),
  line({ format: "bullet", projectId: "2" }), line({ section: "compare", table: { columns: ["a", "b"], rows: [["c", "d"]] } }), line({ section: "ask_builder", format: "step" }), line({ section: "ask_builder" }), line({ section: "ask_builder", format: "step" }),
];

describe("the layout of an answer", () => {
  it("puts lines under their part, names a project when it changes, and counts steps on past a line between them", () => {
    expect(layOut(LONG, "1").map(({ from, heading, project, format, apart, start, lines }) => [from, heading, project, format, apart, start, lines.length])).toEqual([
      [0, null, null, "text", false, 1, 1], [1, null, null, "text", true, 1, 1], [2, "record", null, "bullet", false, 1, 1], [3, null, "2", "bullet", false, 1, 2],
      [5, "compare", null, "text", false, 1, 1], [6, "ask_builder", null, "step", false, 1, 1], [7, null, null, "text", false, 2, 1], [8, null, null, "step", false, 2, 1],
    ]);
  });

  it("only ever adds to the end: what is on the page keeps its heading, name and place", () => {
    const shape = (count: number) => layOut(LONG.slice(0, count), "1").map(({ from, heading, project, format, start, apart }) => JSON.stringify([from, heading, project, format, start, apart]));
    for (let count = 1; count < LONG.length; count += 1) expect(shape(count + 1).slice(0, shape(count).length)).toEqual(shape(count));
  });

  it("copies the same parts, and says of each line what it rests on", () => {
    const text = answerText({ claims: [], ask: { project: { id: "1" } }, statements: [
      said("DEMO first.", { section: "answer" }), said("DEMO bullet.", { section: "expert", kind: "view", format: "bullet" }),
      said("", { section: "compare", table: { columns: ["Check", "A"], rows: [["Units", ""]] } }), said("DEMO ask.", { section: "ask_builder", format: "step" }), said("DEMO ask two.", { section: "ask_builder", format: "step" }),
      said("DEMO news.", { section: "web", kind: "web", format: "bullet", web: [{ title: "x", url: "https://example.com/a", site: "example.com", seenAt: null }] }),
    ] }, [], () => null, en);
    expect(text).toBe(["DEMO first.", "How an expert reads it\n- DEMO bullet. (CRUX’s reading, not a record)", "Side by side\nCheck | A\nUnits | Not given", "Questions for the builder\n1. DEMO ask.\n2. DEMO ask two.", "From the internet, not part of the CRUX grade\n- DEMO news. (https://example.com/a)", "CRUX Preview, not a valuation."].join("\n\n"));
  });
});

describe("facts shown before the answer", () => {
  const early = (text: string) => said(text, { section: "answer", early: true });
  const copy = (words: typeof en, facts: AgentStatement[]) => answerText({ claims: [], ask: { project: { id: "1" } }, factsAt: 1, facts, statements: [said("DEMO date.", { section: "answer" }), said("DEMO answer.", { section: "answer" })] }, [], () => null, words);
  it("are copied under their own title, at their place", () => {
    expect(copy(en, [early("DEMO grade."), early("DEMO risk.")])).toBe("DEMO date.\n\nFrom the records\n- DEMO grade.\n- DEMO risk.\n\nDEMO answer.\n\nCRUX Preview, not a valuation.");
  });
});

describe("the bold words before a line", () => {
  const line = (section: "record" | "ask_builder" | "expert" | null, label: string, kind: "record" | "general" | "view" = "record") => ({ kind, section, format: "bullet" as const, projectId: null, sources: [], table: null, label });
  it("are given once under a heading, where the check changes", () => {
    expect(labelOf(line("record", "Price"), undefined)).toBe("Price");
    expect(labelOf(line("record", "Price"), line("record", "Price"))).toBeNull();
    expect(labelOf(line("record", "Papers"), line("record", "Price"))).toBe("Papers");
  });
  it("are left out where they say nothing new, and stay in answers without parts", () => {
    expect(labelOf(line("ask_builder", "General knowledge", "general"), undefined)).toBeNull();
    expect(labelOf(line("expert", "Price", "view"), undefined)).toBeNull();
    expect(labelOf(line(null, "Price"), line(null, "Price"))).toBe("Price");
  });
});
