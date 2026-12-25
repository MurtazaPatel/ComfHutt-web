import { normalizeSearchText } from "@/lib/fg1/search";
import type { PublicIndexRow } from "@/lib/fg1/types";

/**
 * What the account service holds about one person: who they are, and the results they got with the older method.
 *
 * Only these two addresses are ever read. Others of that service (/crux/score, /crux/report) can work out a new score
 * with the older method when they are merely opened. Nothing read here is stored, in the browser or anywhere else.
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";
const LIMIT_MS = 15_000;

/** The sign-in service of this page. Taken from the page, because importing it would add it to every public page. */
interface Service {
  session?: { user?: { id?: string } | null; getToken: (options?: { skipCache?: boolean }) => Promise<string | null> } | null;
  buildUserProfileUrl?: () => string;
}
const service = () => (globalThis as { Clerk?: Service }).Clerk;
const isStill = (accountId: string) => service()?.session?.user?.id === accountId;

/** Reads one address for one account. It fails, rather than answering, if someone else is signed in by the time it is done. */
async function read(path: "/crux/auth/me" | "/crux/searches/recent", accountId: string, signal: AbortSignal): Promise<unknown> {
  const ask = async (again: boolean) => {
    const token = isStill(accountId) ? await service()?.session?.getToken(again ? { skipCache: true } : undefined) : null;
    if (!token || !isStill(accountId)) throw new Error("This account is not signed in any more.");
    return fetch(`${API_URL}${path}`, { cache: "no-store", credentials: "omit", headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.any([signal, AbortSignal.timeout(LIMIT_MS)]) });
  };
  let response = await ask(false);
  if (response.status === 401) response = await ask(true);
  if (!response.ok) throw new Error(`The account service answered ${response.status}.`);
  const body = await response.json() as { data?: unknown } | null;
  if (!isStill(accountId)) throw new Error("This account is not signed in any more.");
  return body?.data;
}

const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.trim() : null);

export interface Person { name: string | null; email: string | null }

export async function readPerson(accountId: string, signal: AbortSignal): Promise<Person> {
  const data = await read("/crux/auth/me", accountId, signal) as Record<string, unknown> | undefined;
  if (data?.userId !== accountId) throw new Error("Not the details of this account.");
  return { name: text(data.displayName), email: text(data.email) };
}

/** One result as it was kept. Nothing in it is worked out again. */
export interface OlderResult {
  id: string;
  /** The project's number in the older service. Old links used it. It is not a number of the public list. */
  propertyId: string | null;
  /** The first part of the address someone typed or chose, which is the project's name. */
  name: string | null;
  place: string | null;
  letter: string | null;
  score: number | null;
  date: string;
}

export function parseOlder(value: unknown): OlderResult | null {
  if (typeof value !== "object" || value === null) return null;
  const row = value as Record<string, unknown>;
  const [id, date] = [text(row.id), text(row.searchedAt)];
  if (!id || !date || Number.isNaN(Date.parse(date))) return null;
  const [name, ...place] = (text(row.addressRaw) ?? "").split(",").map((part) => part.trim()).filter(Boolean);
  const grade = text(row.scoreGrade);
  return {
    id, date, propertyId: text(row.propertyId), name: name ?? null, place: place.join(", ") || null,
    // The oldest rows hold a word such as "Good" here, and "NR" means none was given. Only a letter is a grade.
    letter: grade && /^[A-D][+-]?$/.test(grade) ? grade : null,
    score: typeof row.cruxScore === "number" && Number.isFinite(row.cruxScore) ? Math.round(row.cruxScore) : null,
  };
}

/** The service gives the latest ones only, at most this many. */
export const MOST_OLDER = 10;

export async function readOlder(accountId: string, signal: AbortSignal): Promise<OlderResult[]> {
  const data = await read("/crux/searches/recent", accountId, signal) as { searches?: unknown } | undefined;
  if (!Array.isArray(data?.searches)) throw new Error("No list came back.");
  return data.searches.flatMap((row: unknown) => parseOlder(row) ?? []).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

export const findOlder = (list: OlderResult[], id: string): OlderResult | null => list.find((item) => item.id === id) ?? list.find((item) => item.propertyId === id) ?? null;

/** The name to look for, when a project of the public list is called exactly that. Similar names are not taken for it. */
export function publishedName(result: OlderResult, rows: PublicIndexRow[]): string | null {
  const name = result.name && normalizeSearchText(result.name);
  return (name && rows.find((row) => normalizeSearchText(row.n) === name)?.n) || null;
}

/** The sign-in service's own page for passwords and sign-in details, if it has one. */
export function accountPage(): string | null {
  try {
    const url = service()?.buildUserProfileUrl?.();
    return url && new URL(url).protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}
