import { accountToken } from "@/lib/auth/account-token";
import type { ChecklistItem } from "./checklist";
import {
  EMPTY_KEPT, joinChecklists, MAX_SAVED, NOWHERE, parseChecklist, parseKept, parseSaved,
  type Checklist, type KeptData, type KeptPlace, type KeptStore, type SavedProject,
} from "./kept";
import type { ProjectRef } from "./project-ref";

/**
 * What someone keeps, in their CRUX account, with a copy in this browser.
 *
 * The copy has the account's last known state and, apart from it, a queue of changes that are not in the account yet.
 * Screens see one laid over the other, so a change shows at once, survives a reload, and is sent when it can be.
 * One worker sends the queue in order and reads the account; tabs take turns through a browser lock.
 */
type Change =
  | { kind: "save"; id: string; project: ProjectRef; savedAt: string }
  | { kind: "unsave"; id: string }
  | { kind: "list"; id: string; project: ProjectRef; items: ChecklistItem[]; at: string }
  | { kind: "unlist"; id: string };
/** `n` tells one change from a later one to the same thing, made while the first was being sent. */
type Queued = Change & { n: string };

interface Copy {
  /** New for each sign-in on this device. An answer to a question from before is ignored. */
  epoch: string;
  /** The account has been read at least once. */
  read: boolean;
  account: KeptData;
  /** Kept in this browser before there was a place in the account. Joined once. */
  join: KeptData | null;
  /** What the account did not take. */
  only: KeptData;
  queue: Queued[];
}

const NEW = "crux-kept:v2:";
const OLD = "crux-kept:v1:";
const REFRESH_MS = 20_000;
const TYPING_MS = 1500;
const TIMEOUT_MS = 15_000;
const WAITS_MS = [5_000, 15_000, 60_000, 300_000];
const PART_BYTES = 200_000;

const random = () => Math.random().toString(36).slice(2);
const size = (data: KeptData | null) => (data ? data.projects.length + Object.keys(data.checklists).length : 0);
const without = <Value,>(record: Record<string, Value>, id: string) => Object.fromEntries(Object.entries(record).filter(([key]) => key !== id));
const about = (change: Change) => `${change.kind === "save" || change.kind === "unsave" ? "project" : "list"}:${change.id}`;
const dropProject = (data: KeptData, id: string): KeptData => ({ ...data, projects: data.projects.filter((item) => item.id !== id) });
const dropList = (data: KeptData, id: string): KeptData => ({ ...data, checklists: without(data.checklists, id) });
const putProject = (data: KeptData, project: SavedProject): KeptData => ({ ...data, projects: [project, ...data.projects.filter((item) => item.id !== project.id)] });
const putList = (data: KeptData, list: Checklist): KeptData => ({ ...data, checklists: { ...data.checklists, [list.project.id]: list } });

/** What the person sees: the account's state, then what only this device has, then the changes on their way. */
function layered({ account, join, only, queue }: Copy): KeptData {
  let data = account;
  for (const extra of [join, only]) {
    if (!extra) continue;
    const added = extra.projects.filter((item) => !account.projects.some(({ id }) => id === item.id));
    const checklists = { ...data.checklists };
    for (const [id, list] of Object.entries(extra.checklists)) {
      const theirs = checklists[id];
      checklists[id] = theirs ? { ...theirs, items: joinChecklists(theirs.items, list.items) } : list;
    }
    data = { projects: [...data.projects, ...added], checklists };
  }
  for (const change of queue) {
    if (change.kind === "save") data = putProject(data, { ...change.project, savedAt: change.savedAt });
    else if (change.kind === "unsave") data = dropProject(data, change.id);
    else if (change.kind === "list") data = putList(data, { project: change.project, items: change.items, updatedAt: change.at });
    else data = dropList(data, change.id);
  }
  return { ...data, projects: [...data.projects].sort((a, b) => b.savedAt.localeCompare(a.savedAt)) };
}

function parseQueue(value: unknown): Queued[] {
  return (Array.isArray(value) ? value : []).flatMap((item: unknown): Queued[] => {
    const { kind, n, id, project, savedAt, items, at } = (item ?? {}) as Record<string, unknown>;
    if (typeof id !== "string" || typeof n !== "string") return [];
    if (kind === "unsave" || kind === "unlist") return [{ kind, id, n }];
    const saved = kind === "save" ? parseSaved({ ...(project as object), savedAt }) : null;
    if (saved) return [{ kind: "save", id, n, project: saved, savedAt: saved.savedAt }];
    const list = kind === "list" ? parseChecklist({ project, items, updatedAt: at }) : null;
    return list ? [{ kind: "list", id, n, project: list.project, items: list.items, at: list.updatedAt }] : [];
  });
}

const json = (raw: string | null): unknown => { try { return JSON.parse(raw ?? "null"); } catch { return null; } };

function parseCopy(raw: string | null): Copy | null {
  const stored = json(raw);
  if (typeof stored !== "object" || stored === null) return null;
  const { epoch, read, account, join, only, queue } = stored as Record<string, unknown>;
  if (typeof epoch !== "string") return null;
  return { epoch, read: read === true, account: parseKept(account), join: join ? parseKept(join) : null, only: parseKept(only), queue: parseQueue(queue) };
}

/** The service did not answer, or not usefully. The change waits and is sent again. */
class Later extends Error { constructor(readonly afterMs = 0) { super("later"); } }
/** The account will not take this one, however often it is sent. */
class Refused extends Error {}
/** Changed on another device since. Nothing was written. */
class Conflict extends Error { constructor(readonly current: Checklist | null) { super("conflict"); } }
const REFUSALS = ["KEPT_LIMIT", "KEPT_PROJECT_NOT_FOUND", "KEPT_BAD_REQUEST", "BODY_TOO_LARGE"];

async function call(accountId: string, method: string, path: string, body?: unknown): Promise<unknown> {
  const token = await accountToken(accountId);
  if (!token) throw new Later();
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api"}/crux/kept${path}`, {
      method, cache: "no-store", signal: stop.signal,
      headers: { Authorization: `Bearer ${token}`, ...(body !== undefined && { "Content-Type": "application/json" }) },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    const answer = await response.json().catch(() => null) as { data?: unknown; current?: unknown; error?: { code?: string; current?: unknown } } | null;
    if (response.ok && answer) return answer.data ?? answer;
    const code = answer?.error?.code ?? "";
    if (code === "KEPT_CONFLICT") throw new Conflict(parseChecklist(answer?.error?.current ?? answer?.current));
    if (REFUSALS.includes(code)) throw new Refused();
    // Anything else, a missing service included: 401, 404 from a server without these addresses, 429, 5xx.
    throw new Later((Number(response.headers.get("Retry-After")) || 0) * 1000);
  } catch (error) {
    if (error instanceof Conflict || error instanceof Refused || error instanceof Later) throw error;
    throw new Later();
  } finally {
    clearTimeout(timer);
  }
}

/** The server's own limits, so one long text never makes it turn a whole list down. */
const itemsToSend = (items: ChecklistItem[]) => items.slice(0, 100).map((item) => ({ ...item, key: item.key.slice(0, 120), label: item.label.slice(0, 300), text: item.text.slice(0, 1500) }));

function createStore(accountId: string): KeptStore {
  const key = NEW + accountId;
  const listeners = new Set<() => void>();
  let raw: string | null | undefined;
  let copy: Copy | null = null;
  let drawn: Copy | null = null;
  let data = EMPTY_KEPT;
  let place = NOWHERE;
  /** This browser blocks storage, so the copy is only in memory. */
  let inTab = false;
  let closed = false, failed = false, tries = 0, readAt = 0;
  let restored: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let working: Promise<void> = Promise.resolve();

  const fresh = (): Copy => {
    let join = EMPTY_KEPT;
    try { join = parseKept(json(window.localStorage.getItem(OLD + accountId))); } catch { /* Blocked: nothing to join. */ }
    return { epoch: random(), read: false, account: EMPTY_KEPT, join: size(join) > 0 ? join : null, only: EMPTY_KEPT, queue: [] };
  };
  const settle = (now: Copy) => {
    if (now !== drawn) data = layered(now);
    drawn = now;
    const unsent = now.queue.length + size(now.join);
    const where = unsent > 0 ? (failed ? "waiting" : "sending") : failed ? "stale" : now.read ? "account" : "reading";
    const next: KeptPlace = { where, tabOnly: inTab, unsent, refused: size(now.only), restored };
    if ((Object.keys(next) as (keyof KeptPlace)[]).some((name) => next[name] !== place[name])) place = next;
  };
  // Always look at what is stored now: another tab may have changed it since.
  const look = (): Copy => {
    let stored = raw;
    if (!inTab) try { stored = window.localStorage.getItem(key); } catch { inTab = true; }
    if (!copy || (!inTab && stored !== raw)) {
      copy = parseCopy(stored ?? null) ?? fresh();
      raw = stored;
      settle(copy);
    }
    return copy;
  };
  const tell = () => { settle(look()); listeners.forEach((listener) => listener()); };
  const write = (next: Copy) => {
    copy = next;
    if (!inTab) {
      const text = JSON.stringify(next);
      try { window.localStorage.setItem(key, text); raw = text; } catch { inTab = true; }
    }
    tell();
  };
  /** An answer counts only while the copy it was asked for is still there: signing out removes that copy. */
  const learn = (epoch: string, change: (now: Copy) => Copy) => {
    const now = look();
    if (now.epoch === epoch) write(change(now));
  };
  const finished = (now: Copy, n: string): Copy => ({ ...now, queue: now.queue.filter((item) => item.n !== n) });

  async function joinOnce(now: Copy, join: KeptData) {
    let bytes = 0;
    const lists = Object.values(join.checklists).filter((list, index) => (bytes += new Blob([JSON.stringify(list.items)]).size) < PART_BYTES || index === 0);
    const sent = new Set(lists.map((list) => list.project.id));
    let account = now.account;
    let left = (_kind: string, _id: string) => true;
    try {
      const answer = await call(accountId, "POST", "/sync", {
        projects: join.projects.map(({ id, savedAt }) => ({ id, ...(savedAt && { savedAt }) })),
        checklists: lists.map((list) => ({ projectId: list.project.id, items: itemsToSend(list.items) })),
      });
      const skipped = ((answer as { skipped?: { kind?: string; id?: string }[] }).skipped ?? []).map(({ kind, id }) => `${kind}:${id}`);
      account = parseKept(answer);
      left = (kind, id) => skipped.includes(`${kind}:${id}`);
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
    }
    learn(now.epoch, (current) => {
      // Read from the present copy, so something removed here in the meantime is not brought back.
      const lists = Object.entries(current.join?.checklists ?? {});
      const rest: KeptData = { projects: [], checklists: Object.fromEntries(lists.filter(([id]) => !sent.has(id))) };
      const only: KeptData = {
        projects: [...current.only.projects, ...(current.join?.projects ?? []).filter(({ id }) => left("project", id))],
        checklists: { ...current.only.checklists, ...Object.fromEntries(lists.filter(([id]) => sent.has(id) && left("checklist", id))) },
      };
      return { ...current, account, only, join: size(rest) > 0 ? rest : null };
    });
    // It is in the account, or noted as refused, and is never joined a second time.
    if (!look().join) try { window.localStorage.removeItem(OLD + accountId); } catch { /* It was never readable. */ }
  }

  async function send(now: Copy, change: Queued) {
    const { epoch } = now;
    const { id, n } = change;
    const version = now.account.checklists[id]?.version;
    try {
      if (change.kind === "save") {
        const saved = parseSaved(await call(accountId, "PUT", `/projects/${id}`)) ?? { ...change.project, savedAt: change.savedAt };
        learn(epoch, (current) => ({ ...finished(current, n), account: putProject(current.account, saved), only: dropProject(current.only, id) }));
      } else if (change.kind === "unsave") {
        await call(accountId, "DELETE", `/projects/${id}`);
        learn(epoch, (current) => ({ ...finished(current, n), account: dropProject(current.account, id) }));
      } else if (change.kind === "list") {
        const answer = await call(accountId, "PUT", `/checklists/${id}`, { items: itemsToSend(change.items), version: version ?? null });
        const list = parseChecklist(answer) ?? { project: change.project, items: change.items, updatedAt: change.at };
        learn(epoch, (current) => ({ ...finished(current, n), account: putList(current.account, list), only: dropList(current.only, id) }));
      } else {
        await call(accountId, "DELETE", `/checklists/${id}${version ? `?version=${encodeURIComponent(version)}` : ""}`);
        learn(epoch, (current) => ({ ...finished(current, n), account: dropList(current.account, id) }));
      }
    } catch (error) {
      if (error instanceof Conflict) {
        const { current: theirs } = error;
        if (change.kind === "unlist" && theirs) restored = theirs.project.name;
        learn(epoch, (current) => ({
          ...(change.kind === "list" ? current : finished(current, n)),
          account: theirs ? putList(current.account, theirs) : dropList(current.account, id),
          // It may have been changed here once more since: the newest state is the one that joins.
          ...(change.kind === "list" && theirs && { queue: current.queue.map((item) => (item.kind === "list" && item.id === id ? { ...item, n: random(), items: joinChecklists(theirs.items, item.items) } : item)) }),
        }));
      } else if (error instanceof Refused) {
        learn(epoch, (current) => ({
          ...finished(current, n),
          only: change.kind === "save" ? putProject(current.only, { ...change.project, savedAt: change.savedAt })
            : change.kind === "list" ? putList(current.only, { project: change.project, items: change.items, updatedAt: change.at }) : current.only,
        }));
      } else throw error;
    }
  }

  async function work(readToo: boolean) {
    try {
      // A bound, so two devices that write the same list at once cannot keep this going.
      for (let step = 0; step < 200 && !closed; step += 1) {
        const now = look();
        if (now.join) await joinOnce(now, now.join);
        else if (now.queue[0]) await send(now, now.queue[0]);
        else break;
      }
      const now = look();
      if (closed) return;
      if (readToo || !now.read) {
        const account = parseKept(await call(accountId, "GET", ""));
        readAt = Date.now();
        learn(now.epoch, (current) => ({ ...current, read: true, account }));
      }
      failed = false;
      tries = 0;
    } catch (error) {
      failed = true;
      const wait = Math.max(WAITS_MS[Math.min(tries, WAITS_MS.length - 1)] ?? 0, error instanceof Later ? error.afterMs : 0);
      tries += 1;
      if (listeners.size > 0) plan(wait, true);
    }
    tell();
  }
  /** One at a time in this tab, and one tab at a time. */
  const run = (readToo: boolean): Promise<void> => {
    clearTimeout(timer);
    if (closed) return working;
    working = working.then(async () => { await ("locks" in navigator ? navigator.locks.request(key, () => work(readToo)) : work(readToo)); }).catch(() => {});
    return working;
  };
  function plan(ms: number, readToo = false) { clearTimeout(timer); timer = setTimeout(() => void run(readToo), ms); }

  /** Kept here at once, then sent. False only if it could be kept in neither place. */
  const add = async (changes: Change[], change: (now: Copy) => Copy = (now) => now): Promise<boolean> => {
    const next = change(look());
    const subjects = new Set(changes.map(about));
    restored = null;
    write({ ...next, queue: [...next.queue.filter((item) => !subjects.has(about(item))), ...changes.map((item) => ({ ...item, n: random() }))] });
    plan(changes.every((item) => item.kind === "list") ? TYPING_MS : 0);
    return !inTab || store.settled(TIMEOUT_MS);
  };

  const refresh = () => { if (failed || look().queue.length > 0 || Date.now() - readAt > REFRESH_MS) { readAt = Date.now(); void run(true); } };
  const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
  const onOnline = () => { tries = 0; void run(true); };
  const onStorage = (event: StorageEvent) => { if (event.key === key || event.key === null) tell(); };

  const store: KeptStore = {
    get: () => { look(); return data; },
    place: () => { look(); return place; },
    subscribe(listener) {
      if (listeners.size === 0) {
        closed = false;
        window.addEventListener("storage", onStorage);
        window.addEventListener("focus", refresh);
        window.addEventListener("online", onOnline);
        document.addEventListener("visibilitychange", onVisible);
        void Promise.resolve().then(() => { if (listeners.size > 0) refresh(); });
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        clearTimeout(timer);
        window.removeEventListener("storage", onStorage);
        window.removeEventListener("focus", refresh);
        window.removeEventListener("online", onOnline);
        document.removeEventListener("visibilitychange", onVisible);
      };
    },
    save: async (projects) => {
      const now = store.get().projects;
      const added = projects.filter((project) => !now.some((item) => item.id === project.id));
      if (added.length === 0) return true;
      if (now.length + added.length > MAX_SAVED) return false;
      const savedAt = new Date().toISOString();
      return add(added.map(({ id, name, builder, area }) => ({ kind: "save", id, savedAt, project: { id, name, builder, area } })));
    },
    remove: (id) => add([{ kind: "unsave", id }], (now) => ({ ...now, join: now.join && dropProject(now.join, id), only: dropProject(now.only, id) })),
    // The new state was made from what was on screen, so it already has what waited to be joined.
    putChecklist: ({ id, name, builder, area }, items) => add(
      [{ kind: "list", id, items, at: new Date().toISOString(), project: { id, name, builder, area } }],
      (now) => ({ ...now, join: now.join && dropList(now.join, id), only: dropList(now.only, id) }),
    ),
    removeChecklist: (id) => add([{ kind: "unlist", id }], (now) => ({ ...now, join: now.join && dropList(now.join, id), only: dropList(now.only, id) })),
    settled: async (ms) => {
      const refusedBefore = store.place().refused;
      const until = Date.now() + ms;
      if (store.place().unsent > 0) void run(false);
      while (store.place().unsent > 0 && Date.now() < until) await new Promise((done) => setTimeout(done, 50));
      return store.place().unsent === 0 && store.place().refused <= refusedBefore;
    },
    forget() {
      clearTimeout(timer);
      try { [NEW, OLD].forEach((start) => window.localStorage.removeItem(start + accountId)); } catch { /* Nothing was stored. */ }
      copy = null;
      raw = undefined;
      restored = null;
      inTab = failed = false;
      tries = readAt = 0;
      closed = true;
      tell();
      return () => { closed = false; void run(true); };
    },
  };
  return store;
}

const stores = new Map<string, KeptStore>();
/** One for each account and page, so every part of the page shares one queue. */
export function accountStore(accountId: string): KeptStore {
  let store = stores.get(accountId);
  if (!store) stores.set(accountId, store = createStore(accountId));
  return store;
}
/** For tests: the page is loaded again. */
export const reloadStores = () => stores.clear();

/**
 * On a shared computer, the copy of anyone who is not signed in now goes, once the account has all of it.
 * Unsent changes stay for that person alone: they are under their id, and no one else's page reads them.
 */
export function clearOthers(accountId: string | null): void {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (!key.startsWith(NEW) || key === NEW + accountId) continue;
      const copy = parseCopy(window.localStorage.getItem(key));
      if (!copy || (copy.queue.length === 0 && size(copy.join) + size(copy.only) === 0)) window.localStorage.removeItem(key);
    }
  } catch { /* Blocked storage holds nothing. */ }
}
