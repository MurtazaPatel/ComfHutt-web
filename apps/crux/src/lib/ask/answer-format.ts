import type { AnswerSource } from "./answers";

/**
 * How a longer answer is laid out. The service names a part by its key; the headings are ours, in the reader's
 * language. A key this page does not know is no key at all: its words are still shown, as plain text.
 */
export const SECTIONS = ["answer", "record", "expert", "for_you", "compare", "unknown", "ask_builder", "papers", "next", "web"] as const;
export type Section = (typeof SECTIONS)[number];
export type LineFormat = "text" | "bullet" | "step";

/** A page on the internet. It is never part of a grade, and never counted among the records. */
export interface WebSource {
  title: string;
  url: string;
  /** Read from the address itself, so a line cannot name one site and lead to another. */
  site: string;
  seenAt: string | null;
}
export interface AnswerTable { columns: string[]; rows: string[][] }

export const MAX_COLUMNS = 6;
export const MAX_ROWS = 20;

export const sectionOf = (value: unknown): Section | null => SECTIONS.find((section) => section === value) ?? null;
export const formatOf = (value: unknown): LineFormat => (value === "bullet" || value === "step" ? value : "text");

/** An https address with no name or password in it, and the site it leads to. */
export function webAddress(value: string | null): { url: string; site: string } | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || !url.hostname.includes(".")) return null;
    return { url: url.toString(), site: url.hostname.replace(/^www\./, "") };
  } catch {
    return null;
  }
}

/** What one line of an answer needs to be laid out. */
export interface Line {
  kind: "record" | "general" | "talk" | "view" | "web";
  section: Section | null;
  format: LineFormat;
  projectId: string | null;
  sources: AnswerSource[];
  table: AnswerTable | null;
}
/**
 * What stands in bold before a line. Under a heading it would say the same thing on every line, so there it is given
 * once, where the check changes, and only among the records. What a line rests on is still said by its source, by the
 * mark after it or by the note under the answer.
 */
export function labelOf<T extends Line & { label: string | null }>(line: T, before: T | undefined): string | null {
  if (line.section === null) return line.label;
  return line.kind === "record" && line.section === "record" && before?.label !== line.label ? line.label : null;
}

/** Lines that stand together. `from` is the first one's place in the answer and never changes while more arrive. */
export interface Block<T extends Line> {
  from: number;
  /** Set where a new part begins and needs its heading. */
  heading: Exclude<Section, "answer"> | null;
  /** Set where the words turn to another project than the one before. */
  project: string | null;
  format: LineFormat;
  /** General words in the open, outside any part, are set apart as one. */
  apart: boolean;
  /** The number the first step has. */
  start: number;
  lines: T[];
}

/**
 * Cuts an answer into its parts. Each line only ever adds to the end: nothing already on the page gets a heading,
 * a name or another place because of a line that came later.
 */
export function layOut<T extends Line>(lines: readonly T[], focus: string | null): Block<T>[] {
  const blocks: Block<T>[] = [];
  let section: Section | null = null;
  let named = focus;
  let steps = 0;
  lines.forEach((line, index) => {
    // A line without a part of its own goes on in the part it is in.
    const now: Section | null = line.section ?? section;
    const opens = now !== section;
    if (opens) steps = 0;
    const project = line.projectId && (line.projectId !== named || (opens && now !== null && now !== "answer" && line.projectId !== focus)) ? line.projectId : null;
    if (line.projectId) named = line.projectId;
    const apart = line.kind === "general" && (now === null || now === "answer");
    const last = blocks.at(-1);
    if (last && !opens && !project && !line.table && !last.lines[0]?.table && last.format === line.format && last.apart === apart) last.lines.push(line);
    else blocks.push({ from: index, heading: opens && now !== null && now !== "answer" ? now : null, project, format: line.format, apart, start: steps + 1, lines: [line] });
    if (line.format === "step") steps += 1;
    section = now;
  });
  return blocks;
}
