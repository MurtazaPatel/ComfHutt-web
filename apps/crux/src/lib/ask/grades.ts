import { getFg1DataProvider, type DataSource, type Fg1DataProvider } from "@/lib/fg1/provider";
import { loadTexts } from "@/lib/ask/texts";
import type { GradePayload } from "@/lib/fg1/types";

export interface StoredGrade {
  status: "graded" | "not_graded";
  /** As stored. `shownPayload` turns it into what a reader sees. */
  payload: GradePayload;
  source: DataSource;
  offline: boolean;
}

/** Short, so a new grade is noticed, and long enough that one screen never asks for the same grade twice. */
const FRESH_MS = 60_000;
const kept = new WeakMap<Fg1DataProvider, Map<string, { at: number; grade: Promise<StoredGrade> }>>();

/**
 * Every grade the chat shows is read through here. Requests made at the same time share one answer. A failure
 * is never kept, so trying again always asks again.
 */
export function readGrade(id: string, options: { maxAgeMs?: number } = {}): Promise<StoredGrade> {
  const provider = getFg1DataProvider();
  let grades = kept.get(provider);
  if (!grades) kept.set(provider, grades = new Map());
  const known = grades.get(id);
  if (known && Date.now() - known.at < (options.maxAgeMs ?? FRESH_MS)) return known.grade;
  const grade = (async (): Promise<StoredGrade> => {
    const { data, source, offline } = await provider.getGrade(id);
    await loadTexts(id, data.payload.graded_at);
    return { status: data.status, payload: data.payload, source, offline };
  })();
  const entry = { at: Date.now(), grade };
  grades.set(id, entry);
  const forget = () => { if (grades.get(id) === entry) grades.delete(id); };
  grade.then((result) => { if (result.offline) forget(); }, forget);
  return grade;
}
