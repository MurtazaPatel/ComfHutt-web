import { normalizeSearchText } from "@/lib/fg1/search";
import type { PublicIndexRow } from "@/lib/fg1/types";
import { QUESTIONS, type QuestionId } from "./answers";

/** Longest message the box accepts. Project names and short questions fit well inside it. */
export const MAX_MESSAGE = 300;
/** How many matches the chat lists before asking the buyer to narrow the search. */
export const MAX_CHOICES = 8;

export type Intent =
  | { kind: "suggested"; question: QuestionId }
  | { kind: "question"; advice: boolean }
  | { kind: "search"; query: string };

const LEAD_IN = /^(?:please\s+)?(?:can you\s+)?(?:grade|check|show(?:\s+me)?|find|search(?:\s+for)?|what about|how about|tell me about)\s+/i;
const QUESTION_WORD = /^(?:is|are|was|were|do|does|did|can|could|will|would|should|has|have|what|whats|why|when|where|who|which|how|tell|explain|compare)\b/;
const ADVICE = /\b(?:should (?:i|we)|safe to|worth (?:it|buying|booking)|good (?:investment|buy|deal)|(?:can|do) (?:i|we) (?:buy|book|invest))\b/;

/**
 * Sort one typed message. Plain rules, no model: a wrong guess here costs the
 * buyer one extra tap, never a wrong grade.
 */
export function readIntent(text: string): Intent {
  const trimmed = text.trim().slice(0, MAX_MESSAGE);
  const normalized = normalizeSearchText(trimmed);
  for (const [question, label] of Object.entries(QUESTIONS) as [QuestionId, string][]) {
    if (normalizeSearchText(label) === normalized) return { kind: "suggested", question };
  }
  const query = trimmed.replace(LEAD_IN, "").replace(/\?+$/, "").trim();
  if (query && query !== trimmed.replace(/\?+$/, "").trim() && !QUESTION_WORD.test(normalizeSearchText(query))) {
    return { kind: "search", query };
  }
  if (trimmed.endsWith("?") || QUESTION_WORD.test(normalized) || ADVICE.test(normalized)) {
    return { kind: "question", advice: ADVICE.test(normalized) };
  }
  return { kind: "search", query: trimmed };
}

export type Resolution =
  | { kind: "open"; row: PublicIndexRow }
  | { kind: "choose"; rows: PublicIndexRow[]; more: boolean; exact: boolean }
  | { kind: "none" };

/** True when each typed word really appears in the row, not only as a fuzzy match. */
function matchesLiterally(query: string, row: PublicIndexRow): boolean {
  const haystack = [row.n, row.b, row.a, row.d, row.id].map((value) => normalizeSearchText(value ?? "")).join(" ");
  return normalizeSearchText(query).split(" ").every((word) => haystack.includes(word));
}

/**
 * Open a project only when there is exactly one literal match. Two phases, two
 * projects or a spelling guess always go back to the buyer to confirm.
 */
export function resolveMatches(query: string, matches: PublicIndexRow[]): Resolution {
  if (matches.length === 0) return { kind: "none" };
  const byId = matches.find((row) => row.id === query.trim());
  if (byId) return { kind: "open", row: byId };
  const literal = matches.filter((row) => matchesLiterally(query, row));
  if (literal.length === 1) return { kind: "open", row: literal[0]! };
  const rows = literal.length > 0 ? literal : matches;
  return { kind: "choose", rows: rows.slice(0, MAX_CHOICES), more: rows.length > MAX_CHOICES, exact: literal.length > 0 };
}

/** The most common areas in the live index, so example chips always lead somewhere real. */
export function topAreas(rows: readonly PublicIndexRow[], limit: number): string[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const area = row.a?.trim();
    if (area) counts.set(area, (counts.get(area) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([area]) => area);
}
