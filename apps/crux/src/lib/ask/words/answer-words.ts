import { tagOf } from "../language";
import type { AgentStatement } from "../agent";
import type { Section } from "../answer-format";
import type { Words } from "./en";

/**
 * The words around an answer, in the language of the ANSWER. An answer can be Hindi or Gujarati on an English screen,
 * and its headings must read with it. The screen's own word files take theirs from here, so each is written once.
 */
export type AnswerLanguage = "en" | "gu" | "hi";
type Part = Exclude<Section, "answer">;
export interface AnswerWords {
  /** Over the facts from the records that are shown before the answer, and the same while the AI is still thinking. */
  facts: string;
  factsWaiting: string;
  sections: Record<Part, string>;
  viewNote: string;
  viewMark: string;
  generalMark: string;
  general: string;
  unnumbered: string;
  emptyCell: string;
  sourceMissing: string;
}

export const ANSWER_WORDS: Record<AnswerLanguage, AnswerWords> = {
  en: {
    facts: "From the records",
    factsWaiting: "From the records, while I think it through",
    general: "General information, not from CRUX records",
    sourceMissing: "(source not given)",
    /** The parts of a longer answer. The service only names the part. */
    sections: {
      record: "What the record shows",
      expert: "How an expert reads it",
      for_you: "What it means for you",
      compare: "Side by side",
      unknown: "Still unknown",
      ask_builder: "Questions for the builder",
      papers: "Papers to ask for",
      next: "What to do next",
      web: "From the internet, not part of the CRUX grade",
    },
    /** Under “How an expert reads it”. */
    viewNote: "CRUX’s reading of the record, not a record itself.",
    /** In brackets after a line. */
    viewMark: "CRUX’s reading",
    generalMark: "general information",
    unnumbered: "Lines without a number are general information or CRUX’s reading, not records.",
    emptyCell: "Not given",
  },
  gu: {
    facts: "રેકોર્ડમાંથી",
    factsWaiting: "હું વિચારું ત્યાં સુધી, રેકોર્ડમાંથી",
    general: "સામાન્ય માહિતી, CRUXના રેકોર્ડમાંથી નહીં",
    sourceMissing: "(સ્ત્રોત આપેલો નથી)",
    sections: {
      record: "રેકોર્ડ શું બતાવે છે",
      expert: "નિષ્ણાત આને કેવી રીતે વાંચે",
      for_you: "તમારા માટે આનો અર્થ",
      compare: "સાથે સાથે સરખામણી",
      unknown: "હજી શું ખબર નથી",
      ask_builder: "બિલ્ડરને પૂછવાના પ્રશ્નો",
      papers: "માંગવાના કાગળો",
      next: "હવે શું કરવું",
      web: "ઇન્ટરનેટ પરથી, CRUX ગ્રેડનો ભાગ નથી",
    },
    viewNote: "આ રેકોર્ડ વિશે CRUXની સમજ છે, પોતે રેકોર્ડ નથી.",
    viewMark: "CRUXની સમજ",
    generalMark: "સામાન્ય માહિતી",
    unnumbered: "જે લીટીમાં નંબર નથી તે સામાન્ય માહિતી અથવા CRUXની સમજ છે, રેકોર્ડ નથી.",
    emptyCell: "આપેલું નથી",
  },
  hi: {
    facts: "रिकॉर्ड से",
    factsWaiting: "जब तक मैं सोचता हूँ, रिकॉर्ड से",
    general: "सामान्य जानकारी, CRUX के रिकॉर्ड से नहीं",
    sourceMissing: "(स्रोत नहीं दिया गया)",
    sections: {
      record: "रिकॉर्ड क्या दिखाता है",
      expert: "कोई जानकार इसे कैसे पढ़ेगा",
      for_you: "आपके लिए इसका मतलब",
      compare: "साथ-साथ तुलना",
      unknown: "अभी क्या पता नहीं है",
      ask_builder: "बिल्डर से पूछने के सवाल",
      papers: "कौन से काग़ज़ माँगें",
      next: "अब क्या करें",
      web: "इंटरनेट से, CRUX ग्रेड का हिस्सा नहीं",
    },
    viewNote: "यह रिकॉर्ड के बारे में CRUX की समझ है, ख़ुद रिकॉर्ड नहीं।",
    viewMark: "CRUX की समझ",
    generalMark: "सामान्य जानकारी",
    unnumbered: "जिन पंक्तियों पर नंबर नहीं है, वे सामान्य जानकारी या CRUX की समझ हैं, रिकॉर्ड नहीं।",
    emptyCell: "नहीं दिया गया",
  },
};

const LETTERS = { gu: /(?=\p{L})\p{Script=Gujarati}/gu, hi: /(?=\p{L})\p{Script=Devanagari}/gu, en: /(?=\p{L})\p{Script=Latin}/gu };

/**
 * Which language an answer is in, and its words. Only the first three lines of prose are read, so headings already
 * on the page do not change while the rest streams in. Internet lines are other people's words and tables are mostly
 * names, so neither counts. `fallback` is the screen's language.
 */
export function answerWords(statements: readonly AgentStatement[], fallback: "en" | "gu"): AnswerWords & { lang: AnswerLanguage } {
  const text = statements.filter(({ kind, table }) => kind !== "web" && !table).slice(0, 3).map((statement) => statement.text).join(" ");
  const count = (of: RegExp) => text.match(of)?.length ?? 0;
  const gu = count(LETTERS.gu), hi = count(LETTERS.hi), en = count(LETTERS.en);
  const least = 0.3 * (gu + hi + en);
  const own = Math.max(gu, hi);
  const lang: AnswerLanguage = own > 0 && own >= least ? (gu >= hi ? "gu" : "hi") : en > 0 ? "en" : fallback;
  return { lang, ...ANSWER_WORDS[lang] };
}

/** The same for a screen: an answer in the screen's own language keeps the screen's own words. */
export function answerWordsFor(statements: readonly AgentStatement[], screen: Words): AnswerWords & { lang: AnswerLanguage } {
  const own = tagOf(screen);
  const found = answerWords(statements, own);
  return found.lang === own ? { ...screen.answer, lang: own } : found;
}
