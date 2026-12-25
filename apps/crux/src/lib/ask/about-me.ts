import type { BuyerNeed } from "@/lib/fg1/types";
import { accountToken } from "@/lib/auth/account-token";

/**
 * What CRUX knows about one signed-in person: five answers they chose, and short notes from their chats.
 *
 * It is read for the confirmed account only, held in memory only, and gone as soon as anyone else is there. The server
 * keeps the keys; the words are in the words files. It decides what comes first, never what a grade is.
 */
export const QUESTIONS = {
  who_for: ["couple", "family", "parents", "rent_out", "invest"],
  late_hurts: ["rent_emi", "school", "family_plan", "not_much", "need_ready"],
  walk_away: ["papers", "late_builder", "hidden_costs", "quality", "area"],
  stage: ["looking", "visited", "chosen", "token", "agreement"],
  budget: ["40l", "70l", "1cr", "2cr", "more", "not_sure"],
} as const;
export type AboutKey = keyof typeof QUESTIONS;
export const ABOUT_KEYS = Object.keys(QUESTIONS) as AboutKey[];
/** How many choices one question takes. */
export const MOST: Record<AboutKey, number> = { who_for: 1, late_hurts: 1, walk_away: 2, stage: 1, budget: 1 };
/** Always a list here, empty when not answered. The server has one value for all but `walk_away`. */
export type Answers = Record<AboutKey, string[]>;

/** What a note is about. One of a kind this page does not know is shown without its kind. */
export const NOTE_KINDS = ["who_lives", "need", "budget_band", "loan", "timing", "stage", "worry", "must_have", "dealbreaker", "project_interest", "told_by_builder", "home_wish"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];
/** Something wanted in or near the home. It says nothing about who the person is, and nothing about any project. */
export const WISHES = ["vastu", "pooja_room", "vegetarian_society", "hospital_nearby", "step_free", "temple", "derasar", "mosque", "church", "gurdwara", "other"] as const;
export type Wish = (typeof WISHES)[number];
/** `text` is always English. A wish comes as a code as well, and has words in every language. */
export interface AboutNote { id: string; text: string; at: string; projectName: string | null; kind: NoteKind | null; wish: Wish | null }
export interface About {
  answers: Answers;
  /** The questions were finished or skipped once, on any device. */
  seen: boolean;
  notes: AboutNote[];
  memoryOn: boolean;
  shareOk: boolean;
}
export interface AboutState {
  /** missing: the service did not answer, or does not have this yet. Then nothing is asked and nothing is shown. */
  status: "loading" | "ready" | "missing";
  value: About | null;
  /** The account was made a moment ago. */
  newcomer: boolean;
}
export interface AboutChange { answers?: Partial<Answers>; seen?: true; memoryOn?: boolean; shareOk?: boolean }
export interface AboutStore {
  get: () => AboutState;
  subscribe: (listener: () => void) => () => void;
  refresh: () => Promise<boolean>;
  save: (change: AboutChange) => Promise<boolean>;
  removeNote: (id: string) => Promise<boolean>;
  removeAll: () => Promise<boolean>;
}

export const NOTHING: AboutState = { status: "loading", value: null, newcomer: false };
const TIMEOUT_MS = 15_000;
const NEW_MS = 30 * 60_000;

type Fields = Record<string, unknown>;
const fields = (value: unknown): Fields => (typeof value === "object" && value !== null && !Array.isArray(value) ? value as Fields : {});

function readNote(value: unknown): AboutNote[] {
  const { id, text, at, project, type, wish, place } = fields(value);
  // For a place of worship, the second code says which.
  const code = type !== "home_wish" ? null : wish === "place_of_worship_nearby" ? place : wish;
  const { name } = fields(project);
  return typeof id === "string" && typeof text === "string" && text.trim() && typeof at === "string"
    ? [{ id, text: text.slice(0, 200), at, projectName: typeof name === "string" && name ? name : null, kind: NOTE_KINDS.find((item) => item === type) ?? null, wish: WISHES.find((item) => item === code) ?? null }] : [];
}
export function readAbout(value: unknown): About | null {
  const { about, seen, notes, memory_on: memoryOn, share_ok: shareOk } = fields(value);
  if (typeof seen !== "boolean" || typeof memoryOn !== "boolean") return null;
  const given = fields(about);
  const answers = Object.fromEntries(ABOUT_KEYS.map((key) => {
    const chosen: unknown[] = Array.isArray(given[key]) ? given[key] : [given[key]];
    return [key, QUESTIONS[key].filter((choice) => chosen.includes(choice)).slice(0, MOST[key])];
  })) as Answers;
  return { answers, seen, memoryOn, shareOk: shareOk === true, notes: (Array.isArray(notes) ? notes : []).flatMap(readNote) };
}

/** When this account was made, as the sign-in service on the page has it. */
function isNewcomer(accountId: string): boolean {
  const { client } = (globalThis as { Clerk?: { client?: { sessions?: { user?: { id?: string; createdAt?: Date | number | null } | null }[] } } }).Clerk ?? {};
  const made = client?.sessions?.find(({ user }) => user?.id === accountId)?.user?.createdAt;
  return made ? Date.now() - new Date(made).getTime() < NEW_MS : false;
}

function createStore(accountId: string): AboutStore & { close: () => void } {
  let now = NOTHING;
  let closed = false;
  let asked = 0;
  const listeners = new Set<() => void>();
  const set = (next: AboutState) => { if (closed) return; now = next; listeners.forEach((listener) => listener()); };
  async function call(method: string, path = "", body?: Fields): Promise<boolean> {
    const mine = ++asked;
    let value: About | null = null;
    try {
      const token = await accountToken(accountId);
      const response = token && !closed ? await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api"}/crux/about-me${path}`, {
        method, headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
        cache: "no-store", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(TIMEOUT_MS),
      }) : null;
      value = response?.ok ? readAbout(await response.json()) : null;
    } catch {
      // As when it says no: what is on screen stays.
    }
    // Each answer is the whole of it, so only the newest one counts.
    if (value && mine === asked) set({ status: "ready", value, newcomer: now.newcomer || isNewcomer(accountId) });
    else if (!value && now.status === "loading") set({ ...now, status: "missing" });
    return value !== null;
  }
  return {
    get: () => now,
    subscribe: (listener) => {
      listeners.add(listener);
      if (listeners.size === 1 && now.status !== "ready") void call("GET");
      return () => { listeners.delete(listener); };
    },
    refresh: () => call("GET"),
    save: ({ answers, seen, memoryOn, shareOk }) => call("PUT", "", {
      ...(answers ? { about: Object.fromEntries(Object.entries(answers).map(([key, chosen]) => [key, key === "walk_away" ? (chosen.length > 0 ? chosen : null) : chosen[0] ?? null])) } : {}),
      ...(seen ? { seen } : {}), ...(memoryOn === undefined ? {} : { memory_on: memoryOn }), ...(shareOk === undefined ? {} : { share_ok: shareOk }),
    }),
    removeNote: (id) => call("DELETE", `/notes/${encodeURIComponent(id)}`),
    removeAll: () => call("DELETE"),
    close: () => { closed = true; now = NOTHING; },
  };
}

/** One person at a time. Asking for another, or for nobody, empties what was read for the last one. */
let current: { id: string; store: ReturnType<typeof createStore> } | null = null;
export function aboutStore(accountId: string | null): AboutStore | null {
  if ((current?.id ?? null) !== accountId) {
    current?.store.close();
    current = accountId === null ? null : { id: accountId, store: createStore(accountId) };
  }
  return current?.store ?? null;
}

/** Which places to start come first, from what they told us. Someone close to paying is that before anything else. */
export function needFrom(about: About | null): BuyerNeed | null {
  if (!about?.memoryOn) return null;
  const [stage] = about.answers.stage, [who] = about.answers.who_for;
  if (stage === "chosen" || stage === "token" || stage === "agreement") return "booking_soon";
  return who === "rent_out" ? "renting" : who === "invest" ? "investing" : who ? "living" : null;
}
