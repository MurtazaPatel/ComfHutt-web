import { publicApiEndpoint } from "@/lib/fg1/api";
import { activeTag, type LanguageTag } from "./language";

/**
 * The stored sentences of a record in the reader's language, as the service gives them: the English sentence, and the
 * same one in Gujarati. They belong to one grade. A sentence that has none is shown in English.
 */
export type Texts = Readonly<Record<string, string>>;
export interface RecordTexts { id: string; gradedAt: string; texts: Texts | null }

const WAIT_MS = 3000;
const MOST = 300;
/** By project and the time it was graded, so a new grade never borrows the sentences of an old one. */
const known = new Map<string, Texts>();
/** The grade of each project this page has shown, so a change of language can bring the sentences for all of them. */
const seen = new Map<string, string>();
const loading = new Map<string, Promise<void>>();
const place = (id: string, gradedAt: string) => `${id} ${gradedAt}`;

/** Nothing from the service is trusted to be of the right shape. */
export function parseTexts(body: unknown, id: string): { gradedAt: string; texts: Texts } | null {
  if (typeof body !== "object" || body === null) return null;
  const { project_id, lang, graded_at, texts } = body as Record<string, unknown>;
  if (project_id !== id || lang !== "gu" || typeof graded_at !== "string" || typeof texts !== "object" || texts === null) return null;
  const pairs = Object.entries(texts).filter((pair): pair is [string, string] => typeof pair[1] === "string" && pair[1].trim() !== "" && pair[1].length < 4000);
  return { gradedAt: graded_at, texts: Object.fromEntries(pairs) };
}

export function rememberTexts({ id, gradedAt, texts }: RecordTexts): void {
  if (typeof window !== "undefined") seen.set(id, gradedAt);
  // The newest answer counts: on the server this module lives on from one page to the next.
  if (!texts) return;
  if (known.size >= MOST && !known.has(place(id, gradedAt))) known.delete(known.keys().next().value!);
  known.set(place(id, gradedAt), texts);
}

export const textsFor = (id: string, gradedAt: string, tag: LanguageTag): Texts | null => (tag === "en" ? null : known.get(place(id, gradedAt)) ?? null);

async function fetchTexts(id: string, gradedAt: string): Promise<void> {
  // A second look when the first belongs to another grade: one of the two was being replaced.
  for (const cache of ["default", "no-store"] as const) {
    const response = await fetch(publicApiEndpoint(`/ask/words/${id}?lang=gu`), { credentials: "omit", cache, headers: { accept: "application/json" }, signal: AbortSignal.timeout(WAIT_MS) });
    if (!response.ok) return;
    const read = parseTexts(await response.json().catch(() => null), id);
    if (!read) return;
    rememberTexts({ id, gradedAt: read.gradedAt, texts: read.texts });
    if (read.gradedAt === gradedAt) return;
  }
}

/** Waited for before a record is shown, so a card never changes language in front of its reader. It never fails. */
export function loadTexts(id: string, gradedAt: string, tag: LanguageTag = activeTag()): Promise<void> {
  seen.set(id, gradedAt);
  if (tag === "en" || known.has(place(id, gradedAt))) return Promise.resolve();
  const key = place(id, gradedAt);
  const running = loading.get(key) ?? fetchTexts(id, gradedAt).catch(() => {}).finally(() => {
    loading.delete(key);
    seen.set(id, gradedAt);
  });
  loading.set(key, running);
  return running;
}

/** The sentences of every record this page has shown. */
export const loadSeenTexts = (tag: LanguageTag): Promise<unknown> => Promise.all([...seen].map(([id, gradedAt]) => loadTexts(id, gradedAt, tag)));

/** For tests. */
export function forgetTexts(): void { known.clear(); seen.clear(); loading.clear(); }

/** Names, credits and methods are never translated: they stay exactly as they are in the record. */
const AS_IT_IS: ReadonlySet<string> = new Set(["project", "attribution", "methodology"]);

/** The same data with each known sentence replaced. Anything without one stays, and nothing else changes. */
export function translate<Value>(value: Value, texts: Texts): Value {
  if (typeof value === "string") return (Object.hasOwn(texts, value) ? texts[value] : value) as Value;
  if (Array.isArray(value)) return value.map((item: unknown) => translate(item, texts)) as Value;
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, AS_IT_IS.has(key) ? item : translate(item, texts)])) as Value;
}
