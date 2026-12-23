import type { GradePayload } from "@/lib/fg1/types";
import { absentFacts, buildAnswer } from "./answers";

/**
 * A checklist for one project, built by plain code from the same stored record as the suggested answers:
 * the questions for the builder, then the papers and details the record does not have.
 */
export interface ChecklistItem {
  key: string;
  group: "ask" | "paper";
  label: string;
  text: string;
  done: boolean;
  note: string;
}

const slug = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 80);

export function buildChecklist(payload: GradePayload): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  const used = new Set<string>();
  const add = (group: ChecklistItem["group"], label: string, text: string) => {
    const base = `${group}:${slug(label)}`;
    let key = base;
    for (let copy = 2; used.has(key); copy += 1) key = `${base}-${copy}`;
    used.add(key);
    items.push({ key, group, label, text, done: false, note: "" });
  };

  for (const point of buildAnswer("ask_builder", payload).points) add("ask", point.label ?? "Question", point.text);
  for (const step of payload.grading_steps) {
    // Nearby places are CRUX's to look up, not the builder's to prove.
    if (step.status !== "missing" || step.check_id === "X") continue;
    add("paper", step.label, `The record says: ${step.finding.trim().replace(/[.]?$/, ".")} Ask for the paper that shows it.`);
  }
  for (const fact of absentFacts(payload)) {
    if (fact === "recent price") continue; // The cost sheet already covers it.
    add("paper", fact.charAt(0).toUpperCase() + fact.slice(1), "This isn’t in the records CRUX reads. Ask the builder for it in writing.");
  }
  return items;
}

/**
 * Bring a kept checklist up to date with the record. Ticks and notes stay. A question that no longer
 * applies is dropped only if nobody has ticked it or written on it.
 */
export function mergeChecklist(kept: ChecklistItem[], fresh: ChecklistItem[]): ChecklistItem[] {
  const before = new Map(kept.map((item) => [item.key, item]));
  const merged = fresh.map((item) => {
    const old = before.get(item.key);
    before.delete(item.key);
    return old ? { ...item, done: old.done, note: old.note } : item;
  });
  return [...merged, ...[...before.values()].filter((item) => item.done || item.note.trim())];
}

const DONE_WORD = { ask: "asked", paper: "received", all: "done" } as const;

/** "2 of 6 asked": progress someone can see, for one part of the list or all of it. */
export function progress(items: ChecklistItem[], part: keyof typeof DONE_WORD = "all"): { done: number; total: number; label: string } {
  const counted = part === "all" ? items : items.filter((item) => item.group === part);
  const done = counted.filter((item) => item.done).length;
  return { done, total: counted.length, label: `${done} of ${counted.length} ${DONE_WORD[part]}` };
}
