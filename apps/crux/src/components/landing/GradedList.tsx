import type { KeyboardEvent, Ref } from "react";
import type { PublicIndexRow } from "@/lib/fg1/types";
import { cn } from "@/lib/utils";

export interface GradedListProps {
  /** Null while the list is on its way: its place is held. */
  rows: PublicIndexRow[] | null;
  listRef: Ref<HTMLUListElement>;
  onPick: (row: PublicIndexRow) => void;
  /** Up from the first name: hand focus back to the box. */
  onLeave: () => void;
}

/** Every project with a grade, by name only. The grade itself is never shown here. The list scrolls inside itself. */
export function GradedList({ rows, listRef, onPick, onLeave }: GradedListProps) {
  // An area says something only when the projects are in different ones.
  const showArea = new Set(rows?.flatMap((row) => row.a ?? [])).size > 1;
  const twoColumns = (rows?.length ?? 0) > 3;

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const names = Array.from(event.currentTarget.querySelectorAll("button"));
    const across = names[1]?.offsetTop === names[0]?.offsetTop ? 2 : 1;
    const step = { ArrowDown: across, ArrowUp: -across, ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = names.indexOf(document.activeElement as HTMLButtonElement) + step;
    if (next < 0) onLeave();
    else names[Math.min(next, names.length - 1)]?.focus();
  };

  return (
    <div className="flex max-h-[inherit] flex-col overflow-hidden rounded-[inherit] border border-crux-border bg-white">
      <p className="shrink-0 border-b border-crux-line px-5 py-3 text-[13px] leading-5 text-crux-text-secondary">{rows ? "Graded so far" : "Getting the list"}</p>
      {!rows ? <div className="h-36 shrink" /> : (
        <ul ref={listRef} aria-label="Projects we have graded" onKeyDown={onKeyDown} className={cn("hero-list min-h-0 overflow-y-auto overscroll-contain", twoColumns && "sm:grid sm:grid-cols-2")}>
          {rows.map((row, i) => {
            // Two projects can share a name. The record number then tells them apart.
            const repeated = rows.some((other) => other !== row && other.n === row.n);
            const detail = [showArea && row.a, repeated && `Record ${row.id}`].filter(Boolean).join(", ");
            return (
              <li key={row.id} className={cn("border-b border-crux-line last:border-b-0", twoColumns && "sm:last:odd:col-span-2 sm:even:border-l sm:[&:nth-last-child(2):nth-child(odd)]:border-b-0")}>
                {/* One stop for Tab, however long the list is; the arrow keys go through the names. */}
                <button
                  type="button"
                  tabIndex={i === 0 ? 0 : -1}
                  data-project-id={row.id}
                  onClick={() => onPick(row)}
                  className="flex h-full min-h-12 w-full touch-manipulation items-center justify-between gap-4 px-5 py-2 text-left transition-colors duration-150 hover:bg-crux-green-tint focus-visible:bg-crux-green-tint focus-visible:outline-offset-[-2px] motion-reduce:transition-none"
                >
                  <span className="min-w-0 break-words text-[15px] font-medium leading-5 text-crux-text-primary">{row.n}</span>
                  {detail && <span className="max-w-[45%] shrink-0 text-right text-[13px] leading-5 text-crux-text-secondary">{detail}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
