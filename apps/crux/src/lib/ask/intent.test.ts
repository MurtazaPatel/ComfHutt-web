import { describe, expect, it } from "vitest";
import { createMockIndexRow } from "@/lib/fg1/factories";
import { readIntent, resolveMatches, topAreas } from "./intent";
import { en } from "@/lib/ask/words/en";

const row = (id: string, n: string, a = "Demo Area") => createMockIndexRow({ id, n, a });

describe("readIntent", () => {
  it.each(["DEMO Heights", "Shela", "demo builder llp", "10038"])("treats %s as a search", (text) => {
    expect(readIntent(text, en)).toEqual({ kind: "search", query: text });
  });
  it.each([["What about DEMO Heights?", "DEMO Heights"], ["grade DEMO Heights", "DEMO Heights"]])(
    "strips the lead-in from %s", (text, query) => {
      expect(readIntent(text, en)).toEqual({ kind: "search", query });
    });
  it.each(["Is there parking?", "how many lifts", "DEMO Heights amenities?"])("treats %s as a question", (text) => {
    expect(readIntent(text, en)).toEqual({ kind: "question", advice: false });
  });
  it.each(["Should I buy this?", "is it safe to book"])("spots a request for advice in %s", (text) => {
    expect(readIntent(text, en)).toEqual({ kind: "question", advice: true });
  });
  it("answers a typed copy of a suggested question", () => {
    expect(readIntent("is it on time", en)).toEqual({ kind: "suggested", question: "on_time" });
  });
});

describe("resolveMatches", () => {
  it("opens a single literal match", () => {
    const only = row("1", "DEMO Heights");
    expect(resolveMatches("demo heights", [only])).toEqual({ kind: "open", row: only });
  });
  it("asks when two phases match, even if one name is exact", () => {
    const rows = [row("1", "DEMO Heights"), row("2", "DEMO Heights Phase 2")];
    expect(resolveMatches("DEMO Heights", rows)).toMatchObject({ kind: "choose", rows, exact: true });
  });
  it("asks before opening a spelling guess", () => {
    expect(resolveMatches("dmhghts", [row("1", "DEMO Heights")])).toMatchObject({ kind: "choose", exact: false });
  });
  it("opens an exact record number and reports no match", () => {
    const rows = [row("100", "A"), row("1001", "B")];
    expect(resolveMatches("100", rows)).toMatchObject({ kind: "open", row: { id: "100" } });
    expect(resolveMatches("x", [])).toEqual({ kind: "none" });
  });
  it("caps a long list and says there are more", () => {
    const rows = Array.from({ length: 9 }, (_, index) => row(String(index + 1), `DEMO ${index}`));
    const found = resolveMatches("demo", rows);
    expect(found).toMatchObject({ kind: "choose", more: true });
    expect(found.kind === "choose" && found.rows).toHaveLength(8);
  });
});

it("takes example areas from the index only", () => {
  expect(topAreas([row("1", "a", "X"), row("2", "b", "Y"), row("3", "c", "Y"), createMockIndexRow({ a: null })], 2)).toEqual(["Y", "X"]);
});
