import { parseRef, type ProjectRef } from "./project-ref";

/**
 * What someone tapped just before they were asked to sign in, so it can be finished when they return.
 * One at a time, in this tab only, used once, and dropped if signing in takes too long to still be meant.
 */
export type KeepAction = "save" | "compare" | "checklist";

export interface Pending {
  action: KeepAction;
  projects: ProjectRef[];
}

const KEY = "crux-pending";
const LASTS_MS = 30 * 60_000;
const ACTIONS: readonly KeepAction[] = ["save", "compare", "checklist"];

export function setPending(pending: Pending): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...pending, at: Date.now() }));
  } catch {
    // Storage can be blocked. Signing in still returns to the project; the tap is needed again.
  }
}

export function clearPending(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // As above.
  }
}

export function peekPending(): Pending | null {
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { action?: unknown; projects?: unknown; at?: unknown } | null;
    if (!stored || typeof stored.at !== "number" || !Array.isArray(stored.projects)) return null;
    const age = Date.now() - stored.at;
    const action = ACTIONS.find((item) => item === stored.action);
    const projects = stored.projects.slice(0, 3).flatMap((item: unknown) => parseRef(item) ?? []);
    return action && projects.length > 0 && age >= 0 && age < LASTS_MS ? { action, projects } : null;
  } catch {
    return null;
  }
}

export function takePending(): Pending | null {
  const pending = peekPending();
  clearPending();
  return pending;
}

const names = (projects: ProjectRef[]) => projects.map((project) => project.name).join(" and ");

/** "Sign in to save X." The same words are used on the prompt and on the sign-in page. */
export function pendingReason({ action, projects }: Pending): string {
  if (action === "save") return `Sign in to save ${names(projects)}`;
  if (action === "checklist") return `Sign in to keep a checklist for ${names(projects)}`;
  return projects.length > 1 ? `Sign in to compare ${names(projects)}` : `Sign in to compare ${names(projects)} with other projects`;
}
