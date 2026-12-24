import type { GradePayload } from "@/lib/fg1/types";
import { markTrial } from "./trial";
import type { Words } from "./words/en";

/**
 * A stored record as the reader sees it: in their language, with trial figures marked.
 *
 * The chat keeps records as they were stored and turns each into what is shown only here, so changing the
 * language changes every card, answer and list at once. The same record in the same language is the same object.
 */
const shown = new WeakMap<GradePayload, { words: Words; payload: GradePayload }>();
const stored = new WeakMap<GradePayload, GradePayload>();

export function shownPayload(record: GradePayload, words: Words): GradePayload {
  const source = storedPayload(record);
  const known = shown.get(source);
  if (known?.words === words) return known.payload;
  const payload = markTrial(source, words);
  shown.set(source, { words, payload });
  if (payload !== source) stored.set(payload, source);
  return payload;
}

/** The record as it was stored, from what is shown. */
export const storedPayload = (payload: GradePayload): GradePayload => stored.get(payload) ?? payload;
