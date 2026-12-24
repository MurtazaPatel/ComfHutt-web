"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useGrades } from "@/components/ask/useGrades";
import type { Viewer } from "@/components/ask/useKept";
import { buildChecklist, mergeChecklist, type ChecklistItem } from "@/lib/ask/checklist";
import type { KeptData } from "@/lib/ask/kept";
import { loadWords } from "@/lib/ask/language";
import { changesSince, lastVisitsFor, type Change, type LastVisits, type Snapshot } from "@/lib/ask/last-visit";
import { refFrom, type ProjectRef } from "@/lib/ask/project-ref";
import { storedPayload } from "@/lib/ask/shown";
import { readAccountSignature } from "@/lib/auth/account-cookie";
import { useWords } from "@/lib/ask/words";
import type { Words } from "@/lib/ask/words/en";
import type { GradePayload } from "@/lib/fg1/types";

/** The home shows the latest few. The rest are one tap away, under Saved. */
export const ON_HOME = 5;

export interface HomeRow {
  project: ProjectRef;
  /** Null when its record could not be loaded this time. */
  payload: GradePayload | null;
  items: ChecklistItem[];
}
export interface Seen { before: Snapshot; payload: GradePayload; changes: Change[] }

export interface ComeBack {
  last: (Seen & { items: ChecklistItem[] }) | null;
  /** Other projects whose record is really different from the one last seen. */
  changed: Seen[];
  rows: HomeRow[];
  retry: (id: string) => void;
}

const NONE: readonly Snapshot[] = [];
const nothing = () => NONE;
const noSubscribe = () => () => {};

/** Whose visits to read. Null while it is not certain who is looking: then nothing is read and nothing is shown. */
export function visitsOf(viewer: Viewer, accountId: string | null): LastVisits | null {
  if (viewer === "in") return accountId ? lastVisitsFor(accountId) : null;
  // "Out" can also mean that the sign-in service did not answer. Someone who may be signed in is not treated as nobody.
  return viewer === "out" && readAccountSignature() === "" ? lastVisitsFor(null) : null;
}

/**
 * What someone comes back to, for the chat home. Null until all of it is known, so it arrives in one piece, and null when
 * there is nothing. It is never in the page the server sends: it needs this browser's storage and a confirmed account.
 * Every figure is read again from the present public record. A project that is hidden or withdrawn is left out.
 */
export function useComeBack({ active, viewer, accountId, kept }: { active: boolean; viewer: Viewer; accountId: string | null; kept: KeptData }): ComeBack | null {
  const t = useWords();
  const store = visitsOf(viewer, accountId);
  const visits = useSyncExternalStore(store?.subscribe ?? noSubscribe, store?.get ?? nothing, nothing);
  const [english, setEnglish] = useState<Words | null>(null);
  /** Whose parts are on screen. From then on one more project from the account joins when it is read, and nothing goes away meanwhile. */
  const [shownFor, setShownFor] = useState<string | null>(null);

  const saved = kept.projects.filter((project) => project.available !== false).slice(0, ON_HOME);
  const wanted = active && store ? [...new Set([...visits.slice(0, ON_HOME).map(({ id }) => id), ...saved.map(({ id }) => id)])] : [];
  const { grade, retry } = useGrades(wanted);

  const any = wanted.length > 0;
  useEffect(() => {
    if (!any) return;
    let gone = false;
    void loadWords("en").then((words) => { if (!gone) setEnglish(words); }).catch(() => {});
    return () => { gone = true; };
  }, [any]);

  const owner = store ? accountId ?? "" : null;
  const loading = wanted.some((id) => grade(id).status === "loading");
  if (owner !== shownFor && (owner === null || (any && english && !loading))) setShownFor(owner);
  if (!store || !any || !english || (loading && shownFor !== owner)) return null;

  const read = (id: string): GradePayload | null => {
    const state = grade(id);
    return state.status === "ready" ? state.payload : null;
  };
  const listFor = (payload: GradePayload | null, id: string): ChecklistItem[] => {
    const before = kept.checklists[id]?.items ?? [];
    return payload ? mergeChecklist(before, buildChecklist(payload, t, english, storedPayload(payload))) : before;
  };
  const seen: Seen[] = visits.slice(0, ON_HOME).flatMap((before) => {
    const payload = read(before.id);
    return payload ? [{ before, payload, changes: changesSince(before, payload) }] : [];
  });
  const [last, ...others] = seen;
  const rows = saved.filter(({ id }) => !["absent", "loading"].includes(grade(id).status)).map((project) => {
    const payload = read(project.id);
    return { project: payload ? refFrom(payload) : project, payload, items: listFor(payload, project.id) };
  });
  if (!last && rows.length === 0) return null;
  return {
    last: last ? { ...last, items: listFor(last.payload, last.before.id) } : null,
    changed: others.filter(({ changes }) => changes.length > 0),
    rows, retry,
  };
}
