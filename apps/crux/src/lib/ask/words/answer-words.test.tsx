import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AnswerLines } from "@/components/ask/AnswerLines";
import type { AgentStatement } from "../agent";
import { WISHES } from "../about-me";
import { answerText } from "../answer-text";
import { WordsContext } from "./index";
import { ANSWER_WORDS, answerWords } from "./answer-words";
import { en } from "./en";
import { gu } from "./gu";
import { WISH_WORDS } from "./wish-words";

const said = (text: string, over: Partial<AgentStatement> = {}): AgentStatement => ({ kind: "record", label: null, text, projectId: null, section: "record", format: "text", sources: [], web: [], table: null, ...over });
const HINDI = said("डेमो: निर्माण का काम फ़ाइल की गई तारीख़ से पीछे है।");
const ENGLISH = said("DEMO Heights is behind the filed date, and this long English line has many more letters than the Hindi one above it.");
const GUJARATI = said("ડેમો: બાંધકામ ફાઇલ કરેલી તારીખથી પાછળ છે.");
const show = (statements: AgentStatement[], words = en) => (
  <WordsContext.Provider value={words}><AnswerLines statements={statements} all={[]} focus={null} nameOf={() => null} pace={null} /></WordsContext.Provider>
);

describe("headings in the language of the answer", () => {
  it("gives a Hindi answer Hindi headings on an English screen, also when copied", () => {
    render(show([HINDI]));
    expect(screen.getByRole("heading", { name: ANSWER_WORDS.hi.sections.record })).toBeInTheDocument();
    expect(answerText({ statements: [HINDI], claims: [], ask: { project: null } }, [], () => null, en)).toContain(ANSWER_WORDS.hi.sections.record);
  });

  it("keeps the Gujarati words on a Gujarati screen", () => {
    render(show([GUJARATI], gu));
    expect(screen.getByRole("heading", { name: gu.answer.sections.record })).toBeInTheDocument();
    expect(gu.answer.sections.record).toBe("રેકોર્ડ શું બતાવે છે");
  });

  it("does not change its mind while the answer streams", () => {
    const first = [HINDI, HINDI, HINDI];
    expect(answerWords([...first, ENGLISH, ENGLISH, ENGLISH], "en").lang).toBe("hi");
    const view = render(show(first));
    view.rerender(show([...first, ENGLISH, ENGLISH]));
    expect(screen.getByRole("heading", { name: ANSWER_WORDS.hi.sections.record })).toBeInTheDocument();
  });

  it("counts letters only, leaves out internet lines and tables, and falls back to the screen", () => {
    expect(answerWords([ENGLISH], "gu").lang).toBe("en");
    expect(answerWords([said("2026: ₹ 40,00,000")], "gu").lang).toBe("gu");
    expect(answerWords([], "en").lang).toBe("en");
    expect(answerWords([said(ENGLISH.text, { kind: "web" }), said("", { table: { columns: ["a", "b"], rows: [["c", "d"]] } }), GUJARATI], "en").lang).toBe("gu");
  });
});

describe("home wishes", () => {
  it("has words for every wish in all three languages", () => {
    for (const lang of ["en", "gu", "hi"] as const) for (const wish of WISHES) expect(WISH_WORDS[lang][wish], `${lang} ${wish}`).toBeTruthy();
  });
});
