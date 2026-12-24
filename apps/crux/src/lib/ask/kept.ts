import type { ChecklistItem } from "./checklist";
import { parseRef, type ProjectRef } from "./project-ref";

/**
 * What a signed-in person keeps: a shortlist, and a checklist for each project.
 *
 * Screens talk only to `KeptStore`. The account is the truth (kept-account.ts, /api/crux/kept). This browser holds a copy
 * under the person's user id, for a fast first view and for changes that are still on their way.
 * Grades are never part of it. Notes are private text: they go to CRUX's own server and nowhere else.
 */
export interface SavedProject extends ProjectRef {
  savedAt: string;
  /** False when CRUX no longer shows the project. Its name is then empty, and only removing it is offered. */
  available?: false;
}

export interface Checklist {
  project: ProjectRef;
  items: ChecklistItem[];
  updatedAt: string;
  available?: false;
  /** The account's own mark for this state of the list. Absent until the account has it. */
  version?: string;
}

export interface KeptData {
  projects: SavedProject[];
  checklists: Record<string, Checklist>;
}

/**
 * Where what is on screen is kept, so a screen can say it truthfully.
 * account: the account confirmed all of it. sending: something is on its way. waiting: it could not be sent yet.
 * stale: nothing is unsent, but the account could not be read just now. reading: never read on this device so far.
 */
export interface KeptPlace {
  where: "reading" | "account" | "sending" | "waiting" | "stale";
  /** This browser blocks storage, so what is unsent lives in this tab only. */
  tabOnly: boolean;
  /** Changes the account does not have yet. */
  unsent: number;
  /** Things the account did not take. They stay on this device. */
  refused: number;
  /** A checklist that was deleted here but had been changed on another device, so it was kept. */
  restored: string | null;
}

/** Every change resolves to false if it could not be kept, so a screen never claims otherwise. */
export interface KeptStore {
  get(): KeptData;
  subscribe(listener: () => void): () => void;
  save(projects: ProjectRef[]): Promise<boolean>;
  remove(projectId: string): Promise<boolean>;
  putChecklist(project: ProjectRef, items: ChecklistItem[]): Promise<boolean>;
  removeChecklist(projectId: string): Promise<boolean>;
  place(): KeptPlace;
  /** True once everything is in the account, false if that takes longer than `ms`. */
  settled(ms: number): Promise<boolean>;
  /**
   * Removes the copy on this device and stops, for signing out. What was not sent is lost, so ask first.
   * If signing out fails, call what it returns to read the account again.
   */
  forget(): () => void;
}

export const NOWHERE: KeptPlace = { where: "reading", tabOnly: false, unsent: 0, refused: 0, restored: null };
export const EMPTY_KEPT: KeptData = { projects: [], checklists: {} };
export const MAX_SAVED = 50;
export const MAX_NOTE = 500;

function parseItem(value: unknown): ChecklistItem | null {
  if (typeof value !== "object" || value === null) return null;
  const { key, group, label, text, done, note } = value as Record<string, unknown>;
  if (typeof key !== "string" || typeof label !== "string" || typeof text !== "string") return null;
  if (group !== "ask" && group !== "paper") return null;
  return { key, group, label, text, done: done === true, note: typeof note === "string" ? note.slice(0, MAX_NOTE) : "" };
}

/** A project as the account or this browser has it. One that is hidden now comes without its name. */
function parseEntry(value: unknown): (ProjectRef & { available?: false }) | null {
  const { id, available } = (value ?? {}) as Record<string, unknown>;
  if (available !== false) return parseRef(value);
  return typeof id === "string" && /^\d{1,10}$/.test(id) ? { id, name: "", builder: null, area: null, available: false } : null;
}

const words = (value: unknown) => (typeof value === "string" ? value : "");

export function parseSaved(value: unknown): SavedProject | null {
  const ref = parseEntry(value);
  return ref && { ...ref, savedAt: words((value as { savedAt?: unknown }).savedAt) };
}

export function parseChecklist(value: unknown): Checklist | null {
  const { project, items, updatedAt, available, version } = (value ?? {}) as Record<string, unknown>;
  const ref = parseEntry(available === false && typeof project === "object" ? { ...project, available } : project);
  if (!ref || !Array.isArray(items)) return null;
  const { available: shown, ...plain } = ref;
  return {
    project: plain, items: items.flatMap((item: unknown) => parseItem(item) ?? []), updatedAt: words(updatedAt),
    ...(shown === false && { available: false as const }), ...(typeof version === "string" && { version }),
  };
}

/** Neither storage nor an answer is trusted: what does not have the right shape is left out. */
export function parseKept(value: unknown): KeptData {
  const { projects, checklists } = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  const lists = Object.values((typeof checklists === "object" && checklists !== null ? checklists : {}) as Record<string, unknown>);
  return {
    projects: (Array.isArray(projects) ? projects : []).flatMap((item: unknown) => parseSaved(item) ?? []),
    checklists: Object.fromEntries(lists.flatMap((item) => { const list = parseChecklist(item); return list ? [[list.project.id, list] as const] : []; })),
  };
}

/** Two states of one checklist, changed apart from each other. Every tick stays, and every note, side by side if they differ. */
export function joinChecklists(theirs: ChecklistItem[], mine: ChecklistItem[]): ChecklistItem[] {
  const own = new Map(mine.map((item) => [item.key, item]));
  const taken = new Set([...theirs, ...mine].map((item) => item.key));
  const joined = theirs.flatMap((item) => {
    const other = own.get(item.key);
    own.delete(item.key);
    if (!other) return [item];
    const done = item.done || other.done;
    const [a, b] = [item.note.trim(), other.note.trim()];
    if (a.includes(b)) return [{ ...item, done }];
    if (b.includes(a)) return [{ ...item, done, note: other.note }];
    const both = `${a}\n${b}`;
    if (both.length <= MAX_NOTE) return [{ ...item, done, note: both }];
    let copy = 2;
    while (taken.has(`${item.key}~${copy}`)) copy += 1;
    taken.add(`${item.key}~${copy}`);
    return [{ ...item, done }, { ...item, key: `${item.key}~${copy}`, done, note: other.note }];
  });
  return [...joined, ...own.values()];
}
