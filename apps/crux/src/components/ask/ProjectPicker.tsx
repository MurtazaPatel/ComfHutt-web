"use client";

import type { KeyboardEvent, Ref } from "react";
import { gradeText } from "@/lib/ask/trial";
import type { PublicIndexRow } from "@/lib/fg1/types";

function resultMode(row: PublicIndexRow) {
  if (row.m === "lettered") return row.g ? gradeText(row.id, row.g) : "Letter grade";
  if (row.m === "scorecard") return "Scorecard";
  return "Not graded yet";
}

export interface ProjectPickerProps {
  rows: PublicIndexRow[];
  onPick: (row: PublicIndexRow) => void;
  listRef?: Ref<HTMLUListElement>;
  /** Up from the first row, or Escape: hand focus back to the box. */
  onLeave?: () => void;
}

/** Matching projects as plain rows. Used under the home box and inside the chat. */
export function ProjectPicker({ rows, onPick, listRef, onLeave }: ProjectPickerProps) {
  const names = new Map<string, number>();
  for (const row of rows) names.set(row.n, (names.get(row.n) ?? 0) + 1);

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.key === "Escape") {
      onLeave?.();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
    const next = buttons.indexOf(document.activeElement as HTMLButtonElement) + (event.key === "ArrowDown" ? 1 : -1);
    event.preventDefault();
    if (next < 0) onLeave?.();
    else buttons[next]?.focus();
  };

  return (
    <ul ref={listRef} aria-label="Matching projects" onKeyDown={onKeyDown} className="divide-y divide-crux-line overflow-hidden rounded-[var(--radius-panel)] border border-crux-border bg-white">
      {rows.map((row) => {
        // Two rows can share a name. The status and record number then tell them apart.
        const repeated = (names.get(row.n) ?? 0) > 1;
        const detail = [row.b, row.a || row.d, row.s].filter(Boolean).join(", ");
        return (
          <li key={row.id}>
            <button
              type="button"
              data-project-id={row.id}
              onClick={() => onPick(row)}
              className="flex min-h-14 w-full items-center gap-4 px-5 py-2.5 text-left transition-colors duration-150 hover:bg-crux-green-tint focus-visible:bg-crux-green-tint focus-visible:outline-offset-[-2px] motion-reduce:transition-none"
            >
              <span className="min-w-0 flex-1">
                <span className="block break-words text-[15px] font-medium text-crux-text-primary">{row.n}</span>
                <span className="mt-0.5 block break-words text-[13px] text-crux-text-secondary">
                  {detail}{repeated && `${detail ? ", " : ""}record ${row.id}`}
                </span>
              </span>
              <span className="shrink-0 text-[13px] text-crux-text-secondary">{resultMode(row)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
