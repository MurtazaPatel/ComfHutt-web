import type { ChecklistItem } from "./checklist";
import { parseRef, type ProjectRef } from "./project-ref";

/**
 * What a signed-in person keeps: a shortlist, and a checklist for each project.
 *
 * Screens talk only to `KeptStore`. Today the one implementation writes to this browser, under the
 * person's user id. Nothing is sent anywhere and nothing is in their account, and every screen that
 * uses it says so.
 *
 * TO MOVE THIS INTO THE ACCOUNT, add a second implementation of KeptStore that calls:
 *
 *   GET    /api/crux/kept                          -> { projects, checklists }
 *   PUT    /api/crux/kept/projects/:projectId      save
 *   DELETE /api/crux/kept/projects/:projectId      remove
 *   PUT    /api/crux/kept/checklists/:projectId    { items: [{ key, group, label, text, done, note }] }
 *   DELETE /api/crux/kept/checklists/:projectId
 *
 * backed by two tables, readable and writable only by their owner:
 *
 *   crux_kept_projects    (user_id, project_id, created_at)                       pk (user_id, project_id)
 *   crux_kept_checklists  (user_id, project_id, items jsonb, updated_at)          pk (user_id, project_id)
 *
 * The user id must come from the verified session, never from the request. Notes are private text, so
 * they need a place in the Privacy Policy and in account deletion before that ships.
 */
export interface SavedProject extends ProjectRef {
  savedAt: string;
}

export interface Checklist {
  project: ProjectRef;
  items: ChecklistItem[];
  updatedAt: string;
}

export interface KeptData {
  projects: SavedProject[];
  checklists: Record<string, Checklist>;
}

/** Every change resolves to false if it could not be kept, so a screen never claims otherwise. */
export interface KeptStore {
  get(): KeptData;
  subscribe(listener: () => void): () => void;
  save(projects: ProjectRef[]): Promise<boolean>;
  remove(projectId: string): Promise<boolean>;
  putChecklist(project: ProjectRef, items: ChecklistItem[]): Promise<boolean>;
  removeChecklist(projectId: string): Promise<boolean>;
}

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

function parseKept(raw: string | null): KeptData {
  try {
    const stored = JSON.parse(raw ?? "null") as { projects?: unknown; checklists?: unknown } | null;
    if (typeof stored !== "object" || stored === null) return EMPTY_KEPT;
    const projects = (Array.isArray(stored.projects) ? stored.projects : []).slice(0, MAX_SAVED).flatMap((item: unknown) => {
      const ref = parseRef(item);
      const savedAt = (item as { savedAt?: unknown } | null)?.savedAt;
      return ref ? [{ ...ref, savedAt: typeof savedAt === "string" ? savedAt : "" }] : [];
    });
    const checklists: Record<string, Checklist> = {};
    for (const value of Object.values((stored.checklists ?? {}) as Record<string, unknown>)) {
      const { project, items, updatedAt } = (value ?? {}) as Record<string, unknown>;
      const ref = parseRef(project);
      if (!ref || !Array.isArray(items)) continue;
      checklists[ref.id] = { project: ref, items: items.flatMap((item: unknown) => parseItem(item) ?? []), updatedAt: typeof updatedAt === "string" ? updatedAt : "" };
    }
    return { projects, checklists };
  } catch {
    return EMPTY_KEPT;
  }
}

const keyFor = (userId: string) => `crux-kept:v1:${userId}`;

export function createBrowserStore(userId: string): KeptStore {
  const key = keyFor(userId);
  const listeners = new Set<() => void>();
  let raw: string | null | undefined;
  let data = EMPTY_KEPT;

  // Always read what is stored now: another tab may have changed it since.
  const get = () => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(key);
    } catch {
      // Storage can be blocked. Then nothing is kept, and each change says so.
    }
    if (stored !== raw) {
      raw = stored;
      data = parseKept(stored);
    }
    return data;
  };

  const change = async (next: (current: KeptData) => KeptData | null) => {
    const updated = next(get());
    if (!updated) return false;
    try {
      window.localStorage.setItem(key, JSON.stringify(updated));
    } catch {
      return false;
    }
    listeners.forEach((listener) => listener());
    return true;
  };

  return {
    get,
    subscribe(listener) {
      const onStorage = (event: StorageEvent) => {
        if (event.key === key || event.key === null) listener();
      };
      listeners.add(listener);
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    save: (projects) => change((current) => {
      const added = projects.filter((project) => !current.projects.some((item) => item.id === project.id));
      if (current.projects.length + added.length > MAX_SAVED) return null;
      const savedAt = new Date().toISOString();
      return { ...current, projects: [...added.map((project) => ({ ...project, savedAt })), ...current.projects] };
    }),
    remove: (projectId) => change((current) => ({ ...current, projects: current.projects.filter((item) => item.id !== projectId) })),
    putChecklist: (project, items) => change((current) => ({
      ...current,
      checklists: { ...current.checklists, [project.id]: { project, items, updatedAt: new Date().toISOString() } },
    })),
    removeChecklist: (projectId) => change((current) => {
      const checklists = { ...current.checklists };
      delete checklists[projectId];
      return { ...current, checklists };
    }),
  };
}
