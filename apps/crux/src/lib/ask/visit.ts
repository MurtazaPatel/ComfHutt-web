import { parseRef, type ProjectRef } from "./project-ref";

/**
 * The projects opened in this visit. Kept in this tab's session storage, so the list survives signing in
 * and is gone when the tab closes. It holds project names only: never what was typed, and never a result, because a
 * stored result would go on showing an old grade after a new one.
 */
export interface VisitProject extends ProjectRef {
  /** The result as last read on this page, in its short form. Empty after a reload, until the list has been read again. */
  outcome: string;
}

export interface Visit {
  projects: VisitProject[];
  /** The one quiet sign-in suggestion of a visit: not reached, on screen, or finished with. */
  nudge: "waiting" | "showing" | "done";
}

const KEY = "crux-visit";
const MAX_PROJECTS = 30;
/** The suggestion waits until the second project, when comparing first makes sense. */
const NUDGE_AT = 2;
const EMPTY: Visit = { projects: [], nudge: "waiting" };

let visit: Visit | null = null;
const listeners = new Set<() => void>();

function read(): Visit {
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { projects?: unknown; nudged?: unknown } | null;
    if (!stored || !Array.isArray(stored.projects)) return EMPTY;
    const projects = stored.projects.slice(0, MAX_PROJECTS).flatMap((item: unknown) => {
      const ref = parseRef(item);
      return ref ? [{ ...ref, outcome: "" }] : [];
    });
    return { projects, nudge: stored.nudged ? "done" : "waiting" };
  } catch {
    return EMPTY;
  }
}

function write(next: Visit) {
  visit = next;
  try {
    // Once shown it counts as used, so a reload never shows it a second time.
    sessionStorage.setItem(KEY, JSON.stringify({ projects: next.projects.map(({ id, name, builder, area }) => ({ id, name, builder, area })), nudged: next.nudge !== "waiting" }));
  } catch {
    // Storage can be blocked. The list then lasts until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

export function getVisit(): Visit {
  visit ??= read();
  return visit;
}

export const getServerVisit = (): Visit => EMPTY;

export function subscribeVisit(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Add a project, or bring its result up to date without moving it in the list. */
export function recordProject(project: VisitProject): void {
  const current = getVisit();
  const known = current.projects.find((item) => item.id === project.id);
  if (known && known.outcome === project.outcome && known.name === project.name) return;
  const projects = known
    ? current.projects.map((item) => (item.id === project.id ? project : item))
    : [project, ...current.projects].slice(0, MAX_PROJECTS);
  const reached = !known && current.nudge === "waiting" && projects.length >= NUDGE_AT;
  write({ projects, nudge: reached ? "showing" : current.nudge });
}

export function dismissNudge(): void {
  if (getVisit().nudge === "showing") write({ ...getVisit(), nudge: "done" });
}

/** The person whose visit this was has signed out. */
export const forgetVisit = (): void => write(EMPTY);

/** For tests: forget what is held in memory, as a reload does. */
export function resetVisit(): void {
  visit = null;
}
