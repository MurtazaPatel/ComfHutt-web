import type { CheckCode, GradePayload, StartingPoint } from "@/lib/fg1/types";
import type { ChecklistItem } from "./checklist";
import { storedPayload } from "./shown";
import { orderPoints, needChoice } from "./starts";

/**
 * What was on screen when a project was last looked at, so a later visit can say what is different.
 *
 * It stays on this device and is sent nowhere. It holds the project's number, the figures of its record and which
 * starting points were talked about: no name, and nothing anyone typed. It is kept apart for each account, and for
 * nobody signed in, so two people on one device never see each other's. An account's own are removed when it signs out.
 */
export interface Snapshot {
  id: string;
  /** When it was last on screen. */
  at: string;
  gradedAt: string;
  readAt: string | null;
  letter: string | null;
  scores: Partial<Record<CheckCode, number>>;
  progressPct: number | null;
  pricePerSqft: number | null;
  /** The starting points already opened. */
  discussed: string[];
}

export interface LastVisits {
  /** The newest first. Empty when there are none, or when storage is blocked. The same array until something changes. */
  get(): readonly Snapshot[];
  subscribe(listener: () => void): () => void;
  remember(payload: GradePayload): void;
  discussed(id: string, pointId: string): void;
  /** Adds visits from elsewhere on this device. The later look at a project counts. */
  join(visits: readonly Snapshot[]): void;
  forget(): void;
}

const PREFIX = "crux-last:";
const MOST = 10;
/** Older than this is no longer "since your visit". */
const KEEP_MS = 180 * 24 * 60 * 60_000;
const NONE: readonly Snapshot[] = [];
const CHECKS: readonly string[] = ["L", "D", "B", "C", "X", "P", "Z"];

/** How much is built, as the builder reported it. The record gives it only inside this one finding. */
export function builtPct(payload: GradePayload): number | null {
  const finding = storedPayload(payload).grading_steps.find((step) => step.check_id === "D" && /^\d{1,3}% built\b/.test(step.finding))?.finding;
  const value = finding ? Number.parseInt(finding, 10) : Number.NaN;
  return value >= 0 && value <= 100 ? value : null;
}

export function snapshot(payload: GradePayload, at: string, discussed: string[] = []): Snapshot {
  return {
    id: payload.project.project_id, at, gradedAt: payload.graded_at, readAt: payload.records_checked_at || null,
    letter: payload.display_mode === "lettered" ? payload.grade_letter : null,
    scores: Object.fromEntries(payload.checks.flatMap((check) => (check.state === "scored" && check.score !== null ? [[check.check_id, Math.round(check.score)]] : []))),
    progressPct: builtPct(payload), pricePerSqft: payload.facts?.price?.per_sqft ?? null, discussed,
  };
}

const isDate = (value: unknown): value is string => typeof value === "string" && !Number.isNaN(Date.parse(value));
const figure = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);

/** Storage can hold anything, so nothing read back is trusted. */
function parse(value: unknown): Snapshot | null {
  if (typeof value !== "object" || value === null) return null;
  const { id, at, gradedAt, readAt, letter, scores, progressPct, pricePerSqft, discussed } = value as Record<string, unknown>;
  if (typeof id !== "string" || !/^\d{1,10}$/.test(id) || !isDate(at) || !isDate(gradedAt) || Date.now() - Date.parse(at) > KEEP_MS) return null;
  return {
    id, at, gradedAt, readAt: isDate(readAt) ? readAt : null,
    letter: typeof letter === "string" && /^[A-D][+-]?$/.test(letter) ? letter : null,
    scores: Object.fromEntries(Object.entries(typeof scores === "object" && scores ? scores : {}).filter(([check, score]) => CHECKS.includes(check) && figure(score) !== null)) as Snapshot["scores"],
    progressPct: figure(progressPct), pricePerSqft: figure(pricePerSqft),
    discussed: Array.isArray(discussed) ? discussed.filter((point): point is string => typeof point === "string" && point.length <= 80).slice(0, 40) : [],
  };
}

function create(key: string): LastVisits {
  let raw: string | null | undefined;
  let kept: readonly Snapshot[] = NONE;
  const listeners = new Set<() => void>();
  const get = () => {
    let now: string | null = null;
    try { now = localStorage.getItem(key); } catch { return NONE; }
    // Read again only when it changed, here or in another tab, so the same list is the same object.
    if (now !== raw) {
      raw = now;
      try {
        const list = JSON.parse(now ?? "[]") as unknown;
        kept = Array.isArray(list) ? list.flatMap((item: unknown) => parse(item) ?? []).slice(0, MOST) : NONE;
      } catch { kept = NONE; }
    }
    return kept;
  };
  const write = (next: readonly Snapshot[]) => {
    try {
      if (next.length) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
    } catch { /* Storage can be blocked. Then there is simply nothing to come back to. */ }
    listeners.forEach((listener) => listener());
  };
  return {
    get,
    subscribe(listener) {
      const elsewhere = (event: StorageEvent) => { if (event.key === key || event.key === null) listener(); };
      listeners.add(listener);
      window.addEventListener("storage", elsewhere);
      return () => { listeners.delete(listener); window.removeEventListener("storage", elsewhere); };
    },
    remember(payload) {
      const list = get();
      const before = list.find((item) => item.id === payload.project.project_id);
      write([snapshot(payload, new Date().toISOString(), before?.discussed), ...list.filter((item) => item !== before)].slice(0, MOST));
    },
    discussed(id, pointId) {
      const list = get();
      if (list.some((item) => item.id === id && !item.discussed.includes(pointId))) write(list.map((item) => (item.id === id ? { ...item, discussed: [...item.discussed, pointId].slice(-40) } : item)));
    },
    join(visits) {
      const newest = new Map<string, Snapshot>();
      for (const item of [...get(), ...visits].sort((a, b) => a.at.localeCompare(b.at))) newest.set(item.id, item);
      write([...newest.values()].sort((a, b) => b.at.localeCompare(a.at)).slice(0, MOST));
    },
    forget: () => write(NONE),
  };
}

const stores = new Map<string, LastVisits>();
/** `null` is nobody signed in. Pass an account id only once the sign-in service has confirmed it. */
export function lastVisitsFor(accountId: string | null): LastVisits {
  const key = `${PREFIX}${accountId ?? "device"}`;
  const store = stores.get(key) ?? create(key);
  stores.set(key, store);
  return store;
}

/**
 * Called once it is known who is here. What was looked at on this device before signing in goes with the person who
 * signed in, and what belongs to an account that is not here any more is removed.
 */
export function settleVisits(accountId: string | null): void {
  const device = lastVisitsFor(null);
  if (accountId && device.get().length > 0) {
    lastVisitsFor(accountId).join(device.get());
    device.forget();
  }
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(PREFIX) && key !== `${PREFIX}device` && key !== `${PREFIX}${accountId}`) lastVisitsFor(key.slice(PREFIX.length)).forget();
    }
  } catch { /* Blocked storage holds nothing. */ }
}

export type Change =
  | { kind: "grade"; from: string | null; to: string | null }
  | { kind: "check"; check: CheckCode; from: number | null; to: number | null }
  | { kind: "progress" | "price"; from: number | null; to: number | null };

/** What is really different, in the order a reader cares about. Empty when nothing is. */
export function changesSince(before: Snapshot, now: GradePayload): Change[] {
  const after = snapshot(now, before.at);
  if (after.id !== before.id) return [];
  const changes: Change[] = [];
  if (before.letter !== after.letter) changes.push({ kind: "grade", from: before.letter, to: after.letter });
  if (before.progressPct !== after.progressPct) changes.push({ kind: "progress", from: before.progressPct, to: after.progressPct });
  if (before.pricePerSqft !== after.pricePerSqft) changes.push({ kind: "price", from: before.pricePerSqft, to: after.pricePerSqft });
  for (const check of CHECKS as readonly CheckCode[]) {
    const from = before.scores[check] ?? null, to = after.scores[check] ?? null;
    if (from !== to) changes.push({ kind: "check", check, from, to });
  }
  return changes;
}

export type NextStep = { kind: "question"; item: ChecklistItem } | { kind: "start"; point: StartingPoint };

/** The one thing still open: a starting point not yet talked about, or a question for the builder not yet ticked. */
export function nextStep(now: GradePayload, before: Snapshot | null, checklist: readonly ChecklistItem[]): NextStep | null {
  const begun = checklist.some((item) => item.done);
  const item = checklist.find((entry) => entry.group === "ask" && !entry.done);
  // Someone who has begun ticking is asking the builder. Everyone else starts with what the record shows.
  if (begun && item) return { kind: "question", item };
  const point = orderPoints(now.starting_points ?? [], needChoice.get()).find((entry) => !before?.discussed.includes(entry.id));
  if (point) return { kind: "start", point };
  return item ? { kind: "question", item } : null;
}
