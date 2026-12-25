import { accountToken } from "@/lib/auth/account-token";
import { readClaim, readKept, readLine, type AgentClaim, type AgentStatement, type KeptAnswer } from "./agent";
import { QUESTION_IDS, type QuestionId } from "./answers";
import type { Effort } from "./effort";
import type { LanguageTag } from "./language";
import type { Words } from "./words/en";

/**
 * The chats someone keeps in their CRUX account.
 *
 * The server saves each finished answer itself. For an answer this page writes from the record, it is told only which
 * answer it was, never the text. The list is read for the confirmed account only, held in memory only, and gone from
 * memory as soon as anyone else is there.
 */
export interface ChatProject { id: string; name: string | null; available: boolean }
export interface ChatRow { id: string; title: string | null; projects: ChatProject[]; updatedAt: string }
export interface OldProject extends ChatProject { gradedAt: string | null; updatedSince: boolean | null }
/** `open` is a project opened by name: its card. */
export type ReadyKey = "open" | QuestionId;
export interface OldTurn {
  id: string;
  at: string;
  mode: "ask" | "check_claims" | "ready";
  effort: Effort;
  question: string;
  quote: string | null;
  statements: AgentStatement[];
  claims: AgentClaim[];
  notice: string | null;
  /** The answer is about a project that is not published now, so the server keeps it back. */
  withheld: boolean;
  projects: OldProject[];
  /** Set for `ready`. The key is null when this page does not know it. */
  ready: { key: ReadyKey | null; projectId: string } | null;
}
export interface OldChat { row: ChatRow; turns: OldTurn[] }

export interface ChatList {
  /** missing: the service did not answer. The chat works without the list, and nothing is said about saving. */
  status: "loading" | "ready" | "missing";
  rows: ChatRow[];
  next: string | null;
  total: number;
  max: number;
  saving: boolean | null;
}
export type Outcome<T> = { ok: true; value: T } | { ok: false; gone: boolean };
export interface ReadyPress { id: string; projectId: string; key: ReadyKey; lang: LanguageTag; thread: string | null; chatId: string | null }

export interface ChatStore {
  accountId: string;
  /** For the answering service. A key that takes long is done without: the question matters more. */
  token: () => Promise<string | null>;
  get: () => ChatList;
  subscribe: (listener: () => void) => () => void;
  refresh: () => Promise<void>;
  more: () => Promise<boolean>;
  read: (id: string, words: Words) => Promise<Outcome<OldChat>>;
  rename: (id: string, title: string) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  removeAll: () => Promise<boolean>;
  setSaving: (saving: boolean) => Promise<boolean>;
  /** What the answering service needs to go on from a stored chat, or from just before one of its turns. */
  resume: (id: string, before: string | null) => Promise<Outcome<string>>;
  /** Tell the account which ready-made answer was shown. */
  ready: (press: ReadyPress) => Promise<Outcome<{ kept: KeptAnswer | null; thread: string | null }>>;
}

export const MAX_TITLE = 120;
export const NO_CHATS: ChatList = { status: "loading", rows: [], next: null, total: 0, max: 0, saving: null };
export const isChatId = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

const TIMEOUT_MS = 15_000;
const TOKEN_MS = 1000;
const REFRESH_MS = 20_000;

type Fields = Record<string, unknown>;
const fields = (value: unknown): Fields => (typeof value === "object" && value !== null && !Array.isArray(value) ? value as Fields : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value : null);
const time = (value: unknown): string | null => (typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : null);

function readProject(value: unknown): ChatProject[] {
  const { id, name, available } = fields(value);
  return typeof id === "string" && /^\d{1,10}$/.test(id) ? [{ id, name: text(name), available: available === true }] : [];
}
function readRow(value: unknown): ChatRow[] {
  const { id, title, projects, updatedAt } = fields(value);
  const at = time(updatedAt);
  return isChatId(id) && at ? [{ id, title: text(title), projects: list(projects).flatMap(readProject), updatedAt: at }] : [];
}
function readTurn(value: unknown, words: Words): OldTurn[] {
  const turn = fields(value);
  const at = time(turn.at);
  if (typeof turn.id !== "string" || !at) return [];
  const { key, project_id: about } = fields(turn.ready);
  const mode = turn.mode === "check_claims" || turn.mode === "ready" ? turn.mode : "ask";
  return [{
    id: turn.id, at, mode,
    ready: mode === "ready" ? { key: key === "open" ? key : QUESTION_IDS.find((id) => id === key) ?? null, projectId: typeof about === "string" ? about : "" } : null,
    effort: turn.effort === "instant" || turn.effort === "high" ? turn.effort : "medium",
    question: text(turn.question) ?? "", quote: text(turn.quote), notice: text(turn.notice),
    statements: list(turn.lines).flatMap((line) => readLine(fields(line), words) ?? []),
    claims: list(turn.claims).flatMap((claim) => readClaim(fields(claim), words) ?? []),
    withheld: turn.withheld === true,
    projects: list(turn.projects).flatMap((item) => readProject(item).map((project) => {
      const { gradedAt, updatedSince } = fields(item);
      return { ...project, gradedAt: time(gradedAt), updatedSince: typeof updatedSince === "boolean" ? updatedSince : null };
    })),
  }];
}

async function call(accountId: string, method: string, path: string, body?: unknown): Promise<Outcome<Fields>> {
  const lost = { ok: false, gone: false } as const;
  const token = await accountToken(accountId);
  if (!token) return lost;
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api"}/crux/chats${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      cache: "no-store", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return { ok: true, value: fields(await response.json()) };
    // Only the service's own word counts: a server without this address answers 404 as well.
    const { code } = fields(fields(await response.json().catch(() => null)).error);
    return { ok: false, gone: response.status === 404 && (code === "CHAT_NOT_FOUND" || code === "CHAT_PROJECT_NOT_FOUND") };
  } catch {
    return lost;
  }
}

function createStore(accountId: string): ChatStore & { close: () => void } {
  let now = NO_CHATS;
  let closed = false;
  let asked = 0;
  let readAt = 0;
  const listeners = new Set<() => void>();
  const set = (next: Partial<ChatList>) => { if (closed) return; now = { ...now, ...next }; listeners.forEach((listener) => listener()); };
  /** A list asked for before a change must not undo what the change did on screen. */
  const change = async (method: string, path: string, body?: unknown) => { const answer = await call(accountId, method, path, body); asked += 1; return answer; };
  const without = (id: string) => { if (now.rows.some((row) => row.id === id)) set({ rows: now.rows.filter((row) => row.id !== id), total: Math.max(0, now.total - 1) }); };

  const refresh = async () => {
    const mine = ++asked;
    readAt = Date.now();
    const answer = await call(accountId, "GET", "");
    if (mine !== asked) return;
    if (!answer.ok || !Array.isArray(answer.value.chats)) {
      // A list already on screen stays when one look fails.
      if (now.status !== "ready") set({ status: "missing" });
      return;
    }
    const { chats, next, total, max, saving } = answer.value;
    const rows = list(chats).flatMap(readRow);
    const oldest = rows.at(-1)?.updatedAt;
    const older = next && oldest ? now.rows.filter((row) => row.updatedAt < oldest && !rows.some(({ id }) => id === row.id)) : [];
    set({
      status: "ready", rows: [...rows, ...older], next: older.length > 0 ? now.next : text(next),
      total: typeof total === "number" ? total : rows.length, max: typeof max === "number" ? max : 0,
      saving: typeof saving === "boolean" ? saving : null,
    });
  };
  const look = () => { if (!document.hidden && Date.now() - readAt > REFRESH_MS) void refresh(); };

  return {
    accountId,
    token: () => Promise.race([accountToken(accountId), new Promise<null>((resolve) => { setTimeout(resolve, TOKEN_MS, null); })]),
    get: () => now,
    subscribe: (listener) => {
      listeners.add(listener);
      if (listeners.size === 1) {
        document.addEventListener("visibilitychange", look);
        window.addEventListener("online", look);
        void Promise.resolve().then(look);
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        document.removeEventListener("visibilitychange", look);
        window.removeEventListener("online", look);
      };
    },
    refresh,
    more: async () => {
      if (!now.next) return true;
      const answer = await call(accountId, "GET", `?cursor=${encodeURIComponent(now.next)}`);
      if (!answer.ok) return false;
      const rows = list(answer.value.chats).flatMap(readRow);
      set({ rows: [...now.rows, ...rows.filter(({ id }) => !now.rows.some((row) => row.id === id))], next: text(answer.value.next) });
      return true;
    },
    read: async (id, words) => {
      // v=2 asks for the answer parts of each saved line. An older server ignores it.
      const answer = await call(accountId, "GET", `/${id}?v=2`);
      if (closed) return { ok: false, gone: false };
      if (!answer.ok) { if (answer.gone) without(id); return answer; }
      const [row] = readRow(answer.value);
      return row ? { ok: true, value: { row, turns: list(answer.value.turns).flatMap((item) => readTurn(item, words)) } } : { ok: false, gone: false };
    },
    rename: async (id, title) => {
      const answer = await change("PATCH", `/${id}`, { title: title.trim().slice(0, MAX_TITLE) });
      if (!answer.ok) { if (answer.gone) without(id); return false; }
      const [renamed] = readRow(answer.value);
      if (renamed) set({ rows: now.rows.map((row) => (row.id === id ? { ...row, title: renamed.title } : row)) });
      return true;
    },
    remove: async (id) => {
      const answer = await change("DELETE", `/${id}`);
      // Deleted on another device a moment ago is deleted.
      if (!answer.ok && !answer.gone) return false;
      without(id);
      return true;
    },
    removeAll: async () => {
      const answer = await change("DELETE", "");
      // As above: a second try can find nothing left.
      const ok = answer.ok || answer.gone;
      if (ok) set({ rows: [], next: null, total: 0 });
      return ok;
    },
    setSaving: async (saving) => {
      const answer = await change("PUT", "/settings", { saving });
      if (answer.ok) set({ saving: answer.value.saving === true });
      return answer.ok;
    },
    resume: async (id, before) => {
      const answer = await call(accountId, "POST", `/${id}/continue`, before ? { before } : {});
      if (!answer.ok) return answer;
      const thread = text(answer.value.thread);
      return thread ? { ok: true, value: thread } : { ok: false, gone: false };
    },
    ready: async ({ id, projectId, key, lang, thread, chatId }) => {
      const body = { id, project_id: projectId, key, lang, ...(thread ? { thread } : chatId ? { chat_id: chatId } : {}) };
      const first = await call(accountId, "POST", "/ready", body);
      // The same press again. The service knows it by its id.
      const answer = first.ok || first.gone || closed ? first : await call(accountId, "POST", "/ready", body);
      return answer.ok ? { ok: true, value: { kept: readKept(answer.value.kept), thread: text(answer.value.thread) } } : answer;
    },
    close: () => { closed = true; asked += 1; now = NO_CHATS; },
  };
}

/** One person at a time. Asking for another, or for nobody, empties what was read for the last one. */
let current: { id: string; store: ReturnType<typeof createStore> } | null = null;
export function chatStore(accountId: string | null): ChatStore | null {
  if ((current?.id ?? null) !== accountId) {
    current?.store.close();
    current = accountId === null ? null : { id: accountId, store: createStore(accountId) };
  }
  return current?.store ?? null;
}

export type Day = "today" | "yesterday" | "earlier";
/** By the reader's own calendar. */
export function chatDays(rows: ChatRow[], now = new Date()): { day: Day; rows: ChatRow[] }[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
  const dayOf = ({ updatedAt }: ChatRow): Day => { const at = Date.parse(updatedAt); return at >= today ? "today" : at >= yesterday ? "yesterday" : "earlier"; };
  return (["today", "yesterday", "earlier"] as const).map((day) => ({ day, rows: rows.filter((row) => dayOf(row) === day) })).filter((group) => group.rows.length > 0);
}
