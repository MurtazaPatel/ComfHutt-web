import type { GradePayload } from "@/lib/fg1/types";
import { tagOf } from "./language";
import { textsFor, translate, type Texts } from "./texts";
import { markTrial } from "./trial";
import type { Words } from "./words/en";

/**
 * A stored record as the reader sees it: its sentences in their language, with trial figures marked.
 *
 * The chat keeps records as they were stored and turns each into what is shown only here, so changing the
 * language changes every card, answer and list at once. The same record in the same language is the same object.
 */
const shown = new WeakMap<GradePayload, { words: Words; texts: Texts | null; payload: GradePayload }>();
const stored = new WeakMap<GradePayload, GradePayload>();

export function shownPayload(record: GradePayload, words: Words): GradePayload {
  const source = storedPayload(record);
  const known = shown.get(source);
  const texts = textsFor(source.project.project_id, source.graded_at, tagOf(words));
  if (known?.words === words && known.texts === texts) return known.payload;
  const payload = markTrial(texts ? translate(source, texts) : source, words);
  shown.set(source, { words, texts, payload });
  if (payload !== source) stored.set(payload, source);
  return payload;
}

/** The record as it was stored, from what is shown. */
export const storedPayload = (payload: GradePayload): GradePayload => stored.get(payload) ?? payload;
