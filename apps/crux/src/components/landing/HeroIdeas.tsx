"use client";

/*
 * IDEAS ROUND ONLY (branch ideas/hero-options). Four ways to replace the row of names under the hero box,
 * chosen with /?hero=1 to /?hero=4. Without it the page is as it was. See ideas/hero-options/IDEAS.md.
 */
import { useState, useSyncExternalStore, type KeyboardEvent, type RefObject } from "react";
import { ChevronDown } from "lucide-react";
import type { PublicIndexRow } from "@/lib/fg1/types";
import { cn } from "@/lib/utils";

export interface Graded {
  rows: PublicIndexRow[];
  state: "loading" | "ready" | "failed";
}
interface IdeaProps {
  graded: Graded;
  onOpen: (row: PublicIndexRow) => void;
}

const readIdea = () => Number(/[?&]hero=([1-4])\b/.exec(window.location.search)?.[1] ?? 0);
export const useHeroIdea = () => useSyncExternalStore(() => () => {}, readIdea, () => 0);

const QUIET = "min-h-11 touch-manipulation rounded-sm text-[14px] text-crux-text-secondary underline decoration-crux-text-secondary/30 underline-offset-4 transition-colors duration-150 hover:text-crux-text-primary hover:decoration-current motion-reduce:transition-none";
const AT_A_TIME = 3;

/** The next few, going round, so the last turn is never short. */
const some = (rows: PublicIndexRow[], from: number, count: number) =>
  Array.from({ length: Math.min(count, rows.length) }, (_, i) => rows[(from + i) % rows.length]);

/** The list did not come. The box still works, so that is what is said. */
const Without = () => <p className="ask-in text-[15px] leading-6 text-crux-text-secondary">Type the name of any Ahmedabad project to begin.</p>;

/** Said only when the list is slow, so a quick page never flashes it. */
const Waiting = () => <p className="ask-in text-[15px] leading-6 text-crux-text-secondary" style={{ animationDelay: "0.8s" }}>Getting the projects we have graded</p>;

/** Name on the left, area on the right. Up from the first row, or Escape, goes back to the box. */
function Register({ rows, listRef, onOpen, onLeave, className }: { rows: PublicIndexRow[]; listRef?: RefObject<HTMLUListElement | null>; onOpen: IdeaProps["onOpen"]; onLeave?: () => void; className?: string }) {
  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.key === "Escape") return onLeave?.();
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
    const next = buttons.indexOf(document.activeElement as HTMLButtonElement) + (event.key === "ArrowDown" ? 1 : -1);
    event.preventDefault();
    if (next < 0) onLeave?.();
    else buttons[next]?.focus();
  };
  return (
    <ul ref={listRef} aria-label="Projects we have graded" onKeyDown={onKeyDown} className={className}>
      {rows.map((row) => (
        <li key={row.id} className="ask-in border-t border-crux-line">
          <button
            type="button"
            data-project-id={row.id}
            onClick={() => onOpen(row)}
            className="flex min-h-11 w-full touch-manipulation items-center justify-between gap-4 px-5 py-2 text-left sm:min-h-12 transition-colors duration-150 hover:bg-crux-green-tint focus-visible:bg-crux-green-tint focus-visible:outline-offset-[-2px] motion-reduce:transition-none"
          >
            <span className="min-w-0 break-words text-[15px] font-medium leading-5 text-crux-text-primary">{row.n}</span>
            {(row.a || row.d) && <span className="shrink-0 text-[13px] text-crux-text-secondary">{row.a || row.d}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** 1. The box opens. At rest there is one quiet line; the list comes from the box when it is wanted. */
export function OpenLine({ graded, open, onToggle }: { graded: Graded; open: boolean; onToggle: () => void }) {
  return (
    <div className="mt-4 flex min-h-11 items-center justify-center">
      {graded.state === "failed" ? <Without /> : (
        <button type="button" aria-expanded={open} aria-controls="hero-graded" onClick={onToggle} className="inline-flex min-h-11 touch-manipulation items-center gap-1.5 rounded-sm px-2 text-[16px] font-medium text-crux-green-deep transition-colors duration-150 hover:text-crux-green-dark motion-reduce:transition-none">
          Choose a project we have graded
          <ChevronDown aria-hidden size={18} />
        </button>
      )}
    </div>
  );
}

export function OpenList({ graded, listRef, onOpen, onLeave }: IdeaProps & { listRef: RefObject<HTMLUListElement | null>; onLeave: () => void }) {
  return (
    <>
      {/* On a phone only the box and its list are left, so nothing of the page shows cut off around them. */}
      <div aria-hidden className="absolute -inset-x-4 -top-40 -z-10 h-[calc(100svh+160px)] bg-white sm:hidden" />
      <div id="hero-graded" data-hero-open className="ask-in absolute inset-x-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-[var(--radius-panel)] border border-crux-border bg-white shadow-[var(--shadow-premium-lg)]">
        <p className="px-5 py-3 text-[13px] leading-5 text-crux-text-secondary">{graded.state === "ready" ? "Graded so far" : "Getting the list"}</p>
        {graded.state === "ready"
          ? <Register rows={graded.rows} listRef={listRef} onOpen={onOpen} onLeave={onLeave} className="max-h-[318px] overflow-y-auto overscroll-contain [&_button]:min-h-12 sm:grid sm:max-h-[171px] sm:grid-cols-2 sm:[&>li:nth-child(even)]:border-l" />
          : <div className="h-[147px]" />}
      </div>
    </>
  );
}

/** 2. One sentence. It says what a visitor gets, and the names in it are the links. */
export function Sentence({ graded, onOpen }: IdeaProps) {
  const [from, setFrom] = useState(0);
  const names = some(graded.rows, from, AT_A_TIME);
  return (
    <div className="mt-4 min-h-[132px] sm:min-h-11 lg:-mx-24">
      {graded.state === "failed" && <Without />}
      {graded.state === "loading" && <Waiting />}
      {graded.state === "ready" && (
        <p aria-live="polite" className="text-balance text-[16px] leading-11 text-crux-text-secondary lg:text-[17px]">
          See what we found on{" "}
          {names.map((row, i) => (
            <span key={row.id}>
              {i > 0 && (i === names.length - 1 ? " or " : ", ")}
              {/* A true link: it wraps like the words around it and can be opened in a new tab. */}
              <a
                href={`/p/${row.id}`}
                data-project-id={row.id}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  onOpen(row);
                }}
                className={cn("touch-manipulation rounded-sm py-3 font-medium text-crux-green-deep underline decoration-crux-green decoration-1 underline-offset-[5px] hover:decoration-2", row.n.length < 30 && "whitespace-nowrap")}
              >
                {row.n}
              </a>
            </span>
          ))}
          .
          {graded.rows.length > AT_A_TIME && <>{" "}<button type="button" onClick={() => setFrom((n) => (n + AT_A_TIME) % graded.rows.length)} className={cn(QUIET, "whitespace-nowrap")}>Show others</button></>}
        </p>
      )}
    </div>
  );
}

/** 3. One at a time. The project here is the one the box is asking about. */
export function OneProject({ graded, row, onOpen, onHold, onNext }: IdeaProps & { row: PublicIndexRow | undefined; onHold: (on: boolean) => void; onNext: () => void }) {
  return (
    <div
      className="mt-4 flex min-h-16 items-center justify-between gap-4 pl-[21px] pr-3 text-left"
      onPointerEnter={() => onHold(true)}
      onPointerDown={() => onHold(true)}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") onHold(false); }}
      onFocus={() => onHold(true)}
      onBlur={() => onHold(false)}
    >
      {graded.state === "failed" && <Without />}
      {graded.state === "loading" && <Waiting />}
      {row && (
        <>
          <button type="button" data-project-id={row.id} onClick={() => onOpen(row)} className="group min-h-14 min-w-0 touch-manipulation rounded-sm text-left">
            <span className="block text-[14px] leading-5 text-crux-text-secondary">See the grade of </span>
            <span key={row.id} className="ask-in mt-0.5 block break-words text-[20px] font-semibold leading-7 tracking-[-0.02em] text-crux-green-deep underline decoration-crux-green decoration-1 underline-offset-[5px] group-hover:decoration-2">{row.n}</span>
          </button>
          {graded.rows.length > 1 && <button type="button" onClick={onNext} className={cn(QUIET, "shrink-0")}>Show another</button>}
        </>
      )}
    </div>
  );
}

/** 4. The list is part of the box: a drawer that is always out. */
export function Drawer({ graded, onOpen }: IdeaProps) {
  const [from, setFrom] = useState(0);
  return (
    <div className="-mt-7 min-h-[206px] sm:min-h-[218px] overflow-hidden rounded-b-[28px] border border-crux-line bg-white/60 pt-7 text-left">
      {graded.state !== "ready" ? <div className="px-5 py-5">{graded.state === "failed" ? <Without /> : <Waiting />}</div> : (
        <>
          <div className="flex min-h-11 items-center justify-between gap-4 px-5">
            <p className="text-[14px] text-crux-text-secondary">Graded so far</p>
            {graded.rows.length > AT_A_TIME && <button type="button" onClick={() => setFrom((n) => (n + AT_A_TIME) % graded.rows.length)} className={QUIET}>Show others</button>}
          </div>
          <Register rows={some(graded.rows, from, AT_A_TIME)} onOpen={onOpen} />
        </>
      )}
    </div>
  );
}
