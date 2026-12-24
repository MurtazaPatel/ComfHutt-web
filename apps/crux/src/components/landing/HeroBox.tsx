"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Composer } from "@/components/ask/Composer";
import { ProjectPicker } from "@/components/ask/ProjectPicker";
import { CHAT_HOME } from "@/config/ask";
import { handOff, type Handoff } from "@/lib/ask/handoff";
import { trackPageView } from "@/lib/fg1/analytics";
import { getFg1DataProvider } from "@/lib/fg1/provider";
import type { PublicIndexRow } from "@/lib/fg1/types";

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
 */
export default function HeroBox() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [matches, setMatches] = useState<PublicIndexRow[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLUListElement>(null);
  const lookup = useRef(0);

  /** Graded projects to open in one tap, so nobody has to know a name to begin. */
  const [ready, setReady] = useState<PublicIndexRow[]>([]);
  const [turn, setTurn] = useState(0);
  const [inUse, setInUse] = useState(false);
  const still = useReducedMotion();

  useEffect(() => {
    trackPageView();
    let gone = false;
    getFg1DataProvider().getIndex()
      .then(({ data }) => { if (!gone) setReady(data.rows.filter((row) => row.m === "lettered").slice(0, 3)); })
      .catch(() => {}); // The box works without them.
    return () => { gone = true; };
  }, []);

  const resting = !inUse && !text;
  useEffect(() => {
    if (still || !resting || ready.length === 0) return;
    const timer = setInterval(() => { if (!document.hidden) setTurn((n) => n + 1); }, EXAMPLE_MS);
    return () => clearInterval(timer);
  }, [still, resting, ready.length]);

  // Every other turn is the plain instruction, so what the box takes is never out of sight for long.
  const step = Math.floor(turn / 2);
  const hint = turn % 2 === 0 || ready.length === 0 || inUse
    ? LABEL
    : EXAMPLES[step % EXAMPLES.length](ready[step % ready.length].n);

  const carry = (handoff: Handoff) => handOff({ ...handoff, top: box.current?.getBoundingClientRect().top });
  const go = (handoff: Handoff) => {
    carry(handoff);
    router.push(CHAT_HOME);
  };
  /** The project list is shared with the chat, so having it early means no wait there. */
  const warm = () => void getFg1DataProvider().getIndex().catch(() => {});

  async function onType(value: string) {
    setText(value);
    const sequence = ++lookup.current;
    const query = value.trim();
    if (query.length < 2) {
      setMatches([]);
      return;
    }
    const found = await getFg1DataProvider().search(query, { limit: 4 }).catch(() => null);
    if (sequence === lookup.current) setMatches(found?.data ?? []);
  }

  return (
    <div className="mx-auto w-full max-w-[680px]" onFocus={warm} onPointerEnter={warm}>
      <div
        ref={box}
        id="search"
        className="hero-box relative text-left"
        onFocus={() => setInUse(true)}
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setInUse(false); }}
      >
        <Composer
          inputRef={input}
          value={text}
          onChange={(value) => void onType(value)}
          onSend={() => { if (text.trim()) go({ text: text.trim() }); }}
          onArrowDown={matches.length ? () => picker.current?.querySelector("button")?.focus() : undefined}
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
        {matches.length > 0 && (
          <div className="ask-in absolute inset-x-0 top-[calc(100%+8px)] z-30 rounded-[var(--radius-panel)] shadow-[var(--shadow-premium-lg)]">
            <ProjectPicker rows={matches} listRef={picker} onPick={(row) => go({ row })} onLeave={() => input.current?.focus()} />
          </div>
        )}
        <p role="status" className="sr-only">{matches.length > 0 ? `${matches.length} matching projects.` : ""}</p>
      </div>

      {/* Its height is held from the start, so nothing below moves when the projects arrive. */}
      <div className="mt-5 flex min-h-[132px] flex-wrap content-start items-center justify-center gap-2 sm:-mx-24 sm:min-h-11">
        {ready.length > 0 && (
          <>
            <span className="ask-in w-full text-[14px] text-crux-text-secondary sm:mr-1 sm:w-auto">Or open one we have graded</span>
            {ready.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => go({ row })}
                className="ask-in min-h-11 touch-manipulation rounded-full border border-crux-green/25 bg-white/70 px-4 text-[14px] font-medium text-crux-green-deep transition-colors duration-150 hover:border-crux-green-mid hover:bg-white focus-visible:rounded-full motion-reduce:transition-none"
              >
                {row.n}
              </button>
            ))}
          </>
        )}
      </div>
      <p className="mt-4 text-[14px] text-crux-text-secondary">Free, no sign-in. Builders never pay for a grade.</p>
    </div>
  );
}
