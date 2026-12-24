import type { GradePayload } from "@/lib/fg1/types";
import { absentFacts, buildAnswer, sentence } from "./answers";
import type { Words } from "./words/en";

/**
 * A checklist for one project, built by plain code from the same stored record as the suggested answers:
 * the questions for the builder, then the papers and details the record does not have.
 */
export interface ChecklistItem {
  /** The same in every language, so a tick stays on its item when the language changes. */
  key: string;
  group: "ask" | "paper";
  label: string;
  text: string;
  done: boolean;
  note: string;
}

const slug = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 80);

function inOneLanguage(payload: GradePayload, words: Words): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  const used = new Set<string>();
  const add = (group: ChecklistItem["group"], label: string, text: string) => {
    const base = `${group}:${slug(label)}`;
    let key = base;
    for (let copy = 2; used.has(key); copy += 1) key = `${base}-${copy}`;
    used.add(key);
    items.push({ key, group, label, text, done: false, note: "" });
  };

  for (const point of buildAnswer("ask_builder", payload, words).points) add("ask", point.label ?? words.kept.question, point.text);
  for (const step of payload.grading_steps) {
    // Nearby places are CRUX's to look up, not the builder's to prove.
    if (step.status !== "missing" || step.check_id === "X") continue;
    add("paper", step.label, words.kept.paperAsk({ finding: sentence(step.finding) }));
  }
  for (const fact of absentFacts(payload)) {
    if (fact === "price") continue; // The cost sheet already covers it.
    const name = words.ready.absent[fact];
    add("paper", name.charAt(0).toUpperCase() + name.slice(1), words.kept.detailAsk);
  }
  return items;
}

/**
 * `stored` is the record before any translation. The keys are made from it in English, and the texts from `payload`, so a
 * tick stays on its question in any language.
 */
export function buildChecklist(payload: GradePayload, words: Words, english: Words, stored: GradePayload = payload): ChecklistItem[] {
  const items = inOneLanguage(payload, words);
  if (words === english) return items;
  const keys = inOneLanguage(stored, english).map((item) => item.key);
  return items.map((item, index) => ({ ...item, key: keys[index] ?? item.key }));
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

/** "2 of 6 asked": progress someone can see, for one part of the list or all of it. */
export function progress(items: ChecklistItem[], words: Words, part: "ask" | "paper" | "all" = "all"): { done: number; total: number; label: string } {
  const counted = part === "all" ? items : items.filter((item) => item.group === part);
  const done = counted.filter((item) => item.done).length;
  const total = counted.length;
  const say = { ask: words.progress.asked, paper: words.progress.received, all: words.progress.done }[part];
  return { done, total, label: say({ done, total }) };
}
