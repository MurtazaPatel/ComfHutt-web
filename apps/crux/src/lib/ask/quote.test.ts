import { describe, expect, it } from "vitest";
import { makeQuote, MAX_QUOTE, offerQuote, receiveQuotes } from "./quote";

describe("words picked out of a page", () => {
  it("joins lines and spaces, and refuses an empty selection", () => {
    expect(makeQuote("  DEMO\n\n   words\there ")).toMatchObject({ text: "DEMO words here", about: { type: "text" }, projectId: null, shortened: false });
    expect(makeQuote(" \n ")).toBeNull();
  });
  it("cuts a long one at a word, inside the limit, and says so", () => {
    const quote = makeQuote("word ".repeat(300))!;
    expect(quote.text.length).toBeLessThanOrEqual(MAX_QUOTE);
    expect(quote.text.endsWith("word")).toBe(true);
    expect(quote.shortened).toBe(true);
    // No spaces to cut at: it still ends on a whole character.
    const emoji = makeQuote(`a${"😀".repeat(400)}`)!;
    expect(emoji.text.length).toBeLessThanOrEqual(MAX_QUOTE);
    expect(emoji.text.isWellFormed()).toBe(true);
  });
  it("hands a quote to the chat on screen, and says when there is none", () => {
    const got: string[] = [];
    const quote = makeQuote("DEMO")!;
    expect(offerQuote(quote)).toBe(false);
    const stop = receiveQuotes((item) => got.push(item.text));
    expect(offerQuote(quote)).toBe(true);
    stop();
    expect(offerQuote(quote)).toBe(false);
    expect(got).toEqual(["DEMO"]);
  });
});
