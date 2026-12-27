"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Composer } from "@/components/ask/Composer";
import { ProjectPicker } from "@/components/ask/ProjectPicker";
import { CHAT_HOME } from "@/config/ask";
import { handOff, type Handoff } from "@/lib/ask/handoff";
import { trackPageView } from "@/lib/fg1/analytics";
import { getFg1DataProvider } from "@/lib/fg1/provider";
import type { PublicIndexRow } from "@/lib/fg1/types";
import { cn } from "@/lib/utils";
import { GradedList } from "./GradedList";
import { opensOnFocus, useBoxPlace } from "./useBoxPlace";

const LABEL = "Type a project, builder or area";
const EXAMPLE_MS = 4200;
/** Questions CRUX can answer from the record. Neutral on purpose: a real project is named in them. */
const EXAMPLES = [
  (name: string) => `How far along is ${name}?`,
  (name: string) => `What should I ask the builder of ${name}?`,
  (name: string) => `Is the price of ${name} fair?`,
];

/**
 * The chat's own box, on the landing page. What is typed or picked here opens in the chat, and the box
 * glides on from where it stood. Nothing typed is put in the address or stored.
 *
 * One list comes out of the box: the graded projects, and in the same place the matches once something is typed.
 */
export default function HeroBox() {
  const router = useRouter();
  const [text, setText] = useState("");
  /** What the search found. Null until there is something to search for, and then the graded projects are shown. */
  const [matches, setMatches] = useState<PublicIndexRow[] | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const lookup = useRef(0);

  /** Graded projects to open in one tap, so nobody has to know a name to begin. Null while they load. */
  const [graded, setGraded] = useState<PublicIndexRow[] | null>(null);
  const failed = graded?.length === 0;
  const [open, setOpen] = useState(false);
  /** What opened the list, to give focus back to. */
  const opener = useRef<HTMLElement | null>(null);
  /** Set when the first name should take focus as soon as it is there. */
  const toNames = useRef(false);
  /** Set when focus returns to the box by itself, which must not open the list again. */
  const quiet = useRef(false);
  const [turn, setTurn] = useState(0);
  const [inUse, setInUse] = useState(false);
  const still = useReducedMotion();

  useEffect(() => {
    trackPageView();
    let gone = false;
    getFg1DataProvider().getIndex()
      .then(({ data }) => data.rows.filter((row) => row.m === "lettered"))
      .catch(() => []) // The box works without them.
      .then((rows) => {
        if (gone) return;
        // The line is about to become plain words, so focus on it would be lost.
        if (rows.length === 0 && document.activeElement === line.current) focusBox();
        setGraded(rows);
      });
    return () => { gone = true; };
  }, []);

  const names = graded?.length ?? 0;
  const resting = !inUse && !text;
  useEffect(() => {
    if (still || !resting || names === 0) return;
    const timer = setInterval(() => { if (!document.hidden) setTurn((n) => n + 1); }, EXAMPLE_MS);
    return () => clearInterval(timer);
  }, [still, resting, names]);

  // Every other turn is the plain instruction, so what the box takes is never out of sight for long.
  const step = Math.floor(turn / 2);
  const hint = turn % 2 === 0 || names === 0 || inUse
    ? LABEL
    : EXAMPLES[step % EXAMPLES.length](graded![step % names].n);

  const carry = (handoff: Handoff) => handOff({ ...handoff, top: box.current?.getBoundingClientRect().top });
  const go = (handoff: Handoff) => {
    carry(handoff);
    router.push(CHAT_HOME);
  };
  /** The project list is shared with the chat, so having it early means no wait there. */
  const warm = () => void getFg1DataProvider().getIndex().catch(() => {});

  const showMatches = open && matches !== null && matches.length > 0;
  const showGraded = open && matches === null && !failed;
  useBoxPlace(wrap, box, open && (!failed || showMatches), () => closeByTouch());

  useEffect(() => {
    if (!open || !toNames.current || !list.current) return;
    toNames.current = false;
    if (document.activeElement !== input.current || opener.current === input.current) list.current.querySelector("button")?.focus({ preventScroll: true });
  }, [open, graded]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (![box, line, sheet].some((part) => part.current?.contains(event.target as Node))) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function focusBox() {
    if (document.activeElement === input.current) return;
    quiet.current = true;
    input.current?.focus({ preventScroll: true });
  }
  function openFrom(from: HTMLElement | null, names = false) {
    opener.current = from;
    toNames.current = names;
    setOpen(true);
  }
  /** Focus goes back to what opened the list, unless someone is already in the box. */
  function closeByKey() {
    setOpen(false);
    if (opener.current === line.current) { if (document.activeElement !== input.current) line.current?.focus({ preventScroll: true }); }
    else focusBox();
  }
  /** As above, but the box does not take focus: on a phone that would bring the keyboard up again. */
  function closeByTouch() {
    setOpen(false);
    if (opener.current === line.current) line.current?.focus({ preventScroll: true });
  }
  function toList() {
    if (showMatches || showGraded) list.current?.querySelector("button")?.focus();
    else openFrom(input.current, true);
  }

  async function onType(value: string) {
    setText(value);
    if (!open) openFrom(input.current);
    const sequence = ++lookup.current;
    const query = value.trim();
    if (query.length < 2) {
      setMatches(null);
      return;
    }
    const found = await getFg1DataProvider().search(query, { limit: 4 }).catch(() => null);
    if (sequence === lookup.current) setMatches(found?.data ?? []);
  }

  return (
    <div
      ref={wrap}
      className="hero-place relative mx-auto w-full max-w-[680px]"
      onFocus={warm}
      onPointerEnter={warm}
      onKeyDown={(event) => { if (event.key === "Escape" && open && !event.nativeEvent.isComposing) closeByKey(); }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next && next !== line.current && !box.current?.contains(next)) setOpen(false);
      }}
    >
      <div ref={sheet} aria-hidden className="hero-sheet bg-background" onClick={closeByTouch} />
      <div
        ref={box}
        id="search"
        className="hero-box relative z-20 text-left"
        onFocus={() => {
          setInUse(true);
          if (document.activeElement !== input.current) return;
          if (!quiet.current && !open && opensOnFocus()) openFrom(input.current);
          quiet.current = false;
        }}
        onBlur={(event) => {
          // Still the page's focus: the window itself was left, and coming back is not a wish to see the list.
          if (document.activeElement === input.current) quiet.current = true;
          if (!event.currentTarget.contains(event.relatedTarget)) setInUse(false);
        }}
        onClick={(event) => { if (event.target === input.current && !open && opensOnFocus()) openFrom(input.current); }}
      >
        <Composer
          inputRef={input}
          value={text}
          onChange={(value) => void onType(value)}
          onSend={() => { if (text.trim()) go({ text: text.trim() }); }}
          onArrowDown={failed && !matches?.length ? undefined : toList}
          label={LABEL}
          placeholder=""
        />
        {/* The hint is drawn over the empty box, so one can fade into the next. The box keeps its own spoken label. */}
        {!text && (
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[21px] right-16 flex items-center overflow-hidden text-[16px] leading-6 text-crux-text-muted">
            <AnimatePresence initial={false} mode="wait">
              <motion.span
                key={hint}
                className="block truncate"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              >
                {hint}
              </motion.span>
            </AnimatePresence>
          </div>
        )}
        {(showMatches || showGraded) && (
          <div id="hero-projects" className={cn("hero-panel ask-in", showMatches && "overflow-y-auto")}>
            {showMatches
              ? <ProjectPicker rows={matches} listRef={list} onPick={(row) => go({ row })} onLeave={focusBox} />
              : <GradedList rows={graded} listRef={list} onPick={(row) => go({ row })} onLeave={focusBox} />}
          </div>
        )}
        <p role="status" className="sr-only">
          {showMatches ? `${matches.length} matching projects.` : showGraded && graded ? `${names} graded ${names === 1 ? "project" : "projects"}. Use the arrow keys to choose one.` : ""}
        </p>
      </div>

      {/* One height, whatever it says, so nothing below moves. */}
      <div className="mt-5 flex min-h-11 items-center justify-center">
        {failed ? <p className="text-[14px] leading-5 text-crux-text-secondary">Type the name of any Ahmedabad project to begin.</p> : (
          <button
            ref={line}
            type="button"
            aria-expanded={open}
            aria-controls="hero-projects"
            tabIndex={open ? -1 : undefined}
            onClick={() => { if (open) closeByTouch(); else openFrom(line.current, true); }}
            className="inline-flex min-h-11 touch-manipulation items-center gap-1 rounded-sm text-[16px] font-medium text-crux-green-deep transition-colors duration-150 hover:text-crux-green-dark motion-reduce:transition-none"
          >
            Choose a project we have graded
            <ChevronDown aria-hidden size={18} />
          </button>
        )}
      </div>
      {/* A short list would end in the middle of these words. */}
      <p className={cn("mt-4 text-[14px] text-crux-text-secondary", (showMatches || showGraded) && "invisible")}>Free, no sign-in. Builders never pay for a grade.</p>
    </div>
  );
}
