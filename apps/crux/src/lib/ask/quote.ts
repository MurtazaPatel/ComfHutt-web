import type { QuoteAbout } from "./agent";

/**
 * Something the reader pointed at, waiting beside the question they are about to type. It is plain text from the
 * page: context for the question, never proof of a fact.
 */
export interface Quote {
  text: string;
  about: QuoteAbout;
  projectId: string | null;
  /** True when the selection was longer than fits, so the reader is told. */
  shortened: boolean;
}

export const MAX_QUOTE = 600;

/** One line of spaces, at most 600 characters, never cut inside a word. */
export function makeQuote(text: string, about: QuoteAbout = { type: "text" }, projectId: string | null = null): Quote | null {
  const plain = text.replace(/\s+/g, " ").trim();
  if (!plain) return null;
  if (plain.length <= MAX_QUOTE) return { text: plain, about, projectId, shortened: false };
  const cut = plain.slice(0, MAX_QUOTE);
  const space = cut.lastIndexOf(" ");
  // Text with no spaces near the end is cut between whole characters, never inside one.
  const end = space > MAX_QUOTE * 0.5 && plain[MAX_QUOTE] !== " " ? cut.slice(0, space) : cut.replace(/[\uD800-\uDBFF]$/, "");
  return { text: end.trimEnd(), about, projectId, shortened: true };
}

type Receiver = (quote: Quote) => void;
let receiver: Receiver | null = null;

/** The chat on screen takes quotes. Only one is on screen at a time. */
export function receiveQuotes(next: Receiver): () => void {
  receiver = next;
  return () => { if (receiver === next) receiver = null; };
}

/** True when a chat on this page took it. Otherwise the caller carries it to the chat. */
export function offerQuote(quote: Quote): boolean {
  if (!receiver) return false;
  receiver(quote);
  return true;
}
