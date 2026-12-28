"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { isLanguage, LANGUAGE_COOKIE, tagOf, type LanguageTag } from "@/lib/ask/language";
import { goesBack, markTourSeen, TOUR_STEPS, type TourStep } from "@/lib/ask/tour";
import { useWords } from "@/lib/ask/words";
import { gradeBand } from "@/lib/grade";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "../useThreadScroll";
import { cardWidth, holePath, linePath, placeCard, type Box } from "./place";

const CARD_WIDTH = 372;
/** The tallest step, with its gap and the edge of the screen. */
const CARD_ROOM = 385;
/** As long as the glide in globals.css (.tour). */
const GLIDE_MS = 520;
/** A second tap this soon after a step is the same tap. */
const DOUBLE_TAP_MS = 350;
/** What a step points at has to stand still before the card goes to it, but is not waited for longer than this. */
const STILL_FRAMES = 3;
const WAIT_MS = 900;
/** The grade has its own moment, when the building becomes the letter. The card lets it finish. */
const REVEAL_MS = 1000;
/** Not on the page by then: it is not coming. */
const LOST_MS = 4000;
const LETTERS = ["A+", "A", "B+", "B", "C+", "C", "D"] as const;

const TARGET: Partial<Record<TourStep, { find: string; pad: number; radius: number; tap?: true }>> = {
  pick: { find: "[data-tour='project']", pad: 5, radius: 99, tap: true },
  grade: { find: "[data-tour='grade']", pad: 12, radius: 18 },
  why: { find: "[data-tour='why']", pad: 5, radius: 99, tap: true },
  source: { find: "[data-tour='source']", pad: 10, radius: 16 },
  yours: { find: "#search form", pad: 5, radius: 32, tap: true },
};

export interface AskTourProps {
  step: TourStep;
  letter: string | null;
  /** The answer they asked for is already there, after going back. */
  answered: boolean;
  onStep: (step: TourStep) => void;
  /** Back to where the answer is, from the last step. */
  onReturn: () => void;
  onHome: () => void;
  /** `write` puts the cursor in the box. */
  onEnd: (write: boolean) => void;
  /** Null when typed questions are not being answered. */
  onSay: ((question: string) => void) | null;
  /** False when the language could not be loaded. */
  onLanguage: (tag: LanguageTag) => Promise<boolean>;
}

const cookieLanguage = () => isLanguage(new RegExp(`(?:^|; )${LANGUAGE_COOKIE}=(\\w+)`).exec(document.cookie)?.[1]);

/** Android tells how much memory a phone has. With little of it, blurring what is behind the card costs frames. */
function isLight(): boolean {
  const { deviceMemory } = navigator as Navigator & { deviceMemory?: number };
  return deviceMemory !== undefined && (deviceMemory <= 4 || navigator.hardwareConcurrency <= 4);
}

/** The part of the screen a phone's keyboard leaves free. */
function visibleBox(): Box {
  const viewport = window.visualViewport;
  if (!viewport || viewport.scale > 1.01) return { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
  return { x: viewport.offsetLeft, y: viewport.offsetTop, w: viewport.width, h: viewport.height };
}

function scrollerOf(element: HTMLElement): HTMLElement | null {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight + 1) return parent;
  }
  return null;
}

/** Brings what a step points at into view, with room for the card over or under it. False when it is well placed already. */
function bring(element: HTMLElement, view: Box): boolean {
  const box = element.getBoundingClientRect(), scroller = scrollerOf(element), clip = scroller?.getBoundingClientRect();
  const top = Math.max(view.y, clip?.top ?? 0), bottom = Math.min(view.y + view.h, clip?.bottom ?? Infinity);
  /** A long way is not worth watching go by. */
  const behaviorFor = (way: number) => (prefersReducedMotion() || Math.abs(way) > view.h * 0.8 ? "auto" as const : "smooth" as const);
  if (box.left < view.x || box.right > view.x + view.w) {
    element.scrollIntoView({ behavior: behaviorFor(0), block: "nearest", inline: "center" });
    return true;
  }
  const beside = view.w - box.width > CARD_WIDTH + 60;
  const room = Math.max(box.top - view.y, view.y + view.h - box.bottom);
  if (!scroller || (box.top >= top && box.bottom <= bottom && (beside || room >= CARD_ROOM))) return false;
  const gap = Math.max(20, Math.min(160, view.y + view.h - top - box.height - CARD_ROOM));
  const way = box.top - top - gap;
  scroller.scrollBy({ behavior: behaviorFor(way), top: way });
  return true;
}

/**
 * The guide: one glass card that glides from one real button to the next. The page under it is the page itself. A hole in
 * the shade lets the one tap through that the step asks for.
 *
 * Positions are written straight to the elements, and CSS moves them there, so a step taken in the middle of a move just
 * bends it. Nothing here waits for an animation to end.
 */
export default function AskTour({ step, letter, answered, onStep, onReturn, onHome, onEnd, onSay, onLanguage }: AskTourProps) {
  const t = useWords();
  const root = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const turned = useRef(0);
  /** The next step is on its way. */
  const leaving = useRef(false);
  const hole = useRef<Box | null>(null);
  /** What the card says. It follows `step` as soon as the page has brought what that step points at. */
  const [shown, setShown] = useState<{ step: TourStep; from: TourStep | null }>({ step, from: null });
  const [light] = useState(isLight);
  /** Asked once and never again: not when the page already knows. */
  const [choose] = useState(() => tagOf(t) === "en" && !cookieLanguage());
  const [switching, setSwitching] = useState<LanguageTag | null>(null);
  const [failed, setFailed] = useState(false);
  const away = step === "reading" || shown.step === "reading";

  useEffect(() => { markTourSeen(); }, []);

  const lost = useEffectEvent(() => {
    if (step === "yours") return onEnd(false);
    onStep("yours");
    onHome();
  });

  const find = (of: TourStep) => {
    const wanted = TARGET[of];
    return wanted ? [...document.querySelectorAll<HTMLElement>(wanted.find)].findLast((element) => element.getClientRects().length > 0) ?? null : null;
  };

  const write = (box: Box, radius: number) => {
    if (!shade.current || !line.current || !ring.current) return;
    hole.current = box;
    shade.current.style.clipPath = holePath(box, radius);
    line.current.style.clipPath = linePath(box, radius);
    ring.current.style.transform = `translate3d(${box.x}px, ${box.y}px, 0)`;
    ring.current.style.width = `${box.w}px`;
    ring.current.style.height = `${box.h}px`;
    ring.current.style.borderRadius = `${Math.min(radius, box.h / 2)}px`;
  };
  /** The hole draws in where it is, while the page under it moves on. It opens again at the next step. */
  const close = useEffectEvent(() => {
    if (!root.current || !ring.current || !hole.current) return;
    const { x, y, w, h } = hole.current;
    root.current.dataset.move = "on";
    write({ x: x + w / 2, y: y + h / 2, w: 0, h: 0 }, 0);
    ring.current.style.opacity = "0";
  });

  /** Puts the hole, the ring and the card where the step wants them. */
  const put = useEffectEvent((of: TourStep, how: "glide" | "follow" | "arrive") => {
    const element = find(of), wanted = TARGET[of];
    if (!root.current || !card.current || !pane.current || !bar.current || !body.current || !shade.current || !ring.current) return;
    if (wanted && !element) return;
    const view = visibleBox();
    // The width comes first: the height of the text depends on it, and a new card has no width yet.
    card.current.style.width = `${cardWidth(CARD_WIDTH, view)}px`;
    const size = { w: CARD_WIDTH, h: bar.current.offsetHeight + pane.current.offsetHeight + 2 };
    let open: Box | null = null;
    if (element && wanted) {
      const box = element.getBoundingClientRect();
      const x = Math.max(4, box.left - wanted.pad), y = Math.max(4, box.top - wanted.pad);
      open = { x, y, w: Math.min(view.x + view.w - 4, box.right + wanted.pad) - x, h: box.bottom + wanted.pad - y };
    }
    const at = placeCard(open, size, view);
    const middle = open ?? at;
    root.current.dataset.move = how === "glide" ? "on" : "off";
    if (how === "arrive") {
      // It opens out from the middle of what it points at.
      write({ x: middle.x + middle.w / 2, y: middle.y + middle.h / 2, w: 0, h: 0 }, 0);
    }
    card.current.style.height = `${at.h}px`;
    card.current.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
    // Only when the card had to be cut to the screen does its text scroll.
    body.current.style.overflowY = at.h < size.h - 1 ? "auto" : "hidden";
    if (how === "arrive") {
      void shade.current.getBoundingClientRect();
      root.current.dataset.move = "on";
    }
    write(open ?? { x: at.x + at.w / 2, y: at.y + at.h / 2, w: 0, h: 0 }, wanted?.radius ?? 0);
    ring.current.style.opacity = open ? "1" : "0";
  });

  // Until the new step's button stands still, the card stays where it is and nothing under it can be tapped.
  useEffect(() => {
    leaving.current = step !== shown.step;
    if (step === shown.step) return;
    if (cover.current) cover.current.hidden = false;
    if (step === "reading") {
      const frame = requestAnimationFrame(() => setShown((now) => ({ step, from: now.step })));
      return () => cancelAnimationFrame(frame);
    }
    let frame = 0, began = 0, still = 0, before = "", brought = false;
    const look = (now: number) => {
      if (!began) { began = now; close(); }
      frame = requestAnimationFrame(look);
      if (shown.step === "reading" && now - began < REVEAL_MS) return;
      const element = find(step);
      if (TARGET[step] && !element) {
        if (now - began > LOST_MS) { cancelAnimationFrame(frame); lost(); }
        return;
      }
      const box = element?.getBoundingClientRect();
      const here = box ? `${Math.round(box.left)} ${Math.round(box.top)} ${Math.round(box.width)}` : "";
      still = here === before ? still + 1 : 0;
      before = here;
      if (still < STILL_FRAMES && now - began < WAIT_MS) return;
      if (element && !brought) {
        brought = true;
        if (bring(element, visibleBox())) {
          still = 0;
          began = now;
          return;
        }
      }
      cancelAnimationFrame(frame);
      setShown((last) => ({ step, from: last.step }));
    };
    frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, [step, shown.step]);

  // The glide itself. Afterwards the card keeps to its button while the page scrolls, turns or makes room for a keyboard.
  useLayoutEffect(() => {
    const { step: now, from } = shown;
    leaving.current = false;
    if (now === "reading") return;
    put(now, from === null || from === "reading" ? "arrive" : "glide");
    turned.current = performance.now();
    if (cover.current) cover.current.hidden = Boolean(TARGET[now]?.tap);
    pane.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    if (body.current) body.current.scrollTop = 0;

    let frame = 0, idle: ReturnType<typeof setTimeout> | undefined, before = "", quiet = 0;
    const read = () => {
      const box = find(now)?.getBoundingClientRect(), view = visibleBox();
      return [box?.left, box?.top, box?.width, box?.height, view.x, view.y, view.w, view.h, pane.current?.offsetHeight].map((value) => Math.round(value ?? -1)).join(" ");
    };
    const keep = () => {
      if (leaving.current) return;
      const here = read();
      if (here !== before) {
        const { w, h } = visibleBox(), element = find(now);
        // Turned or made smaller: there may be no room left where it stood.
        if (element && size !== `${w} ${h}`) bring(element, visibleBox());
        size = `${w} ${h}`;
        if (before) put(now, performance.now() - turned.current < GLIDE_MS ? "glide" : "follow");
        before = here;
        quiet = 0;
      } else quiet += 1;
      // Once all is quiet it only looks now and then. A scroll or a turn wakes it at once.
      if (quiet < 30) frame = requestAnimationFrame(keep);
      else idle = setTimeout(() => { frame = requestAnimationFrame(keep); }, 250);
    };
    const wake = () => {
      clearTimeout(idle);
      cancelAnimationFrame(frame);
      quiet = 0;
      frame = requestAnimationFrame(keep);
    };
    const { w, h } = visibleBox();
    let size = `${w} ${h}`;
    before = read();
    wake();
    window.addEventListener("resize", wake);
    document.addEventListener("scroll", wake, true);
    window.visualViewport?.addEventListener("resize", wake);
    window.visualViewport?.addEventListener("scroll", wake);
    return () => {
      clearTimeout(idle);
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", wake);
      document.removeEventListener("scroll", wake, true);
      window.visualViewport?.removeEventListener("resize", wake);
      window.visualViewport?.removeEventListener("scroll", wake);
    };
  }, [shown]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (away) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onEnd(false);
    } else if (event.key === "Tab") {
      const target = TARGET[step]?.tap && step === shown.step ? find(step) : null;
      const own = ["[data-pane='in'] button", "[data-bar] button"].flatMap((part) => [...(card.current?.querySelectorAll<HTMLElement>(part) ?? [])]);
      const stops = [...(target ? [target.querySelector<HTMLElement>("textarea") ?? target] : []), ...own];
      event.preventDefault();
      const here = stops.indexOf(document.activeElement as HTMLElement);
      stops[here < 0 ? (event.shiftKey ? stops.length - 1 : 0) : (here + (event.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus();
    }
  });
  // Tapping into the box on the last step is the lesson learned.
  const onFocus = useEffectEvent((event: FocusEvent) => {
    if (step === "yours" && shown.step === "yours" && event.target instanceof HTMLTextAreaElement) onEnd(false);
  });
  useEffect(() => {
    const key = (event: KeyboardEvent) => onKey(event), focus = (event: FocusEvent) => onFocus(event);
    document.addEventListener("keydown", key, true);
    document.addEventListener("focusin", focus);
    return () => { document.removeEventListener("keydown", key, true); document.removeEventListener("focusin", focus); };
  }, []);

  /** One tap, one step, however fast the finger. */
  const once = (action: () => void) => () => {
    if (step !== shown.step || performance.now() - turned.current < DOUBLE_TAP_MS) return;
    action();
  };
  const last = () => { onStep("yours"); onHome(); };
  const next: Partial<Record<TourStep, () => void>> = { grade: () => onStep(answered ? "source" : "why"), source: last };
  const back: Partial<Record<TourStep, () => void>> = {
    grade: onHome,
    why: () => (letter ? onStep("grade") : onHome()),
    source: () => (letter ? onStep("grade") : onHome()),
    yours: onReturn,
  };
  const pickLanguage = (tag: LanguageTag) => once(async () => {
    if (switching) return;
    setFailed(false);
    setSwitching(tag);
    const done = await onLanguage(tag);
    setSwitching(null);
    if (done) onStep("pick");
    else setFailed(true);
  });

  const say = (of: TourStep) => {
    if (of === "welcome") {
      return (
        <>
          <h2 tabIndex={-1}>{t.tour.welcome.title}</h2>
          {choose && <p lang="gu" className="mt-1 text-[17px] font-semibold leading-7 text-crux-green-dark">{t.tour.otherTitle}</p>}
          <p>{t.tour.welcome.body}</p>
          {choose ? (
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button type="button" lang="gu" aria-disabled={switching !== null} onClick={pickLanguage("gu")} className="btn-crux tour-big">ગુજરાતી</button>
              <button type="button" lang="en" aria-disabled={switching !== null} onClick={pickLanguage("en")} className="btn-crux btn-crux--outline tour-big">English</button>
            </div>
          ) : <button type="button" onClick={once(() => onStep("pick"))} className="btn-crux tour-big mt-5 w-full">{t.tour.show}<ArrowRight aria-hidden size={18} /></button>}
          {failed && <p role="alert">{t.language.failed}</p>}
        </>
      );
    }
    if (of === "reading") return null;
    const { title, body: text } = t.tour[of];
    return (
      <>
        <h2 tabIndex={-1}>{title}</h2>
        <p>{text}</p>
        {of === "grade" && (
          <>
            <ol aria-hidden className="mt-4 flex justify-between gap-1">
              {LETTERS.map((item) => (
                <li key={item} className={cn("flex h-8 min-w-8 items-center justify-center rounded-full px-1.5 text-[14px] font-semibold", item === letter ? "text-white" : "text-crux-text-secondary")} style={item === letter ? { background: gradeBand(item).fg } : undefined}>{item}</li>
              ))}
            </ol>
            <p className="text-[13px]! leading-5!">{t.tour.record}</p>
          </>
        )}
        {of === "yours" && onSay && (
          <button type="button" onClick={once(() => { onEnd(false); onSay(t.tour.question); })} className="mt-4 flex min-h-12 w-full touch-manipulation items-center gap-3 rounded-[var(--radius-card)] border border-crux-green/40 bg-white/60 px-4 py-2 text-left transition-colors duration-150 hover:bg-crux-green-tint motion-reduce:transition-none">
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium leading-6 text-crux-text-primary">{t.tour.question}</span>
              <span className="block text-[13px] leading-5 text-crux-text-secondary">{t.tour.questionCost}</span>
            </span>
            <ArrowRight aria-hidden size={17} className="shrink-0 text-crux-green-dark" />
          </button>
        )}
        {(back[of] || next[of] || of === "yours") && (
          <div className="tour-foot flex items-center justify-between gap-3">
            {back[of] ? <button type="button" onClick={once(back[of])} className="tour-quiet -ml-3">{t.tour.back}</button> : <span />}
            {next[of] && <button type="button" onClick={once(next[of])} className="btn-crux tour-big">{t.tour.next}<ArrowRight aria-hidden size={18} /></button>}
            {of === "yours" && <button type="button" onClick={once(() => onEnd(true))} className="btn-crux tour-big">{t.tour.start}</button>}
          </div>
        )}
      </>
    );
  };

  const count = TOUR_STEPS.indexOf(shown.step) + 1;
  const reverse = shown.from !== null && goesBack(shown.from, shown.step);
  return (
    <div ref={root} className="tour" data-step={shown.step} data-away={away} data-light={light}>
      <div ref={shade} className="tour-shade" />
      {/* Closes the hole while there is nothing to tap in it. */}
      <div ref={cover} className="tour-cover" />
      <div ref={line} className="tour-line" />
      {/* The glow. It comes once the card has landed, so it is made anew for each step. */}
      <div key={`ring-${shown.step}`} ref={ring} aria-hidden className="tour-ring" data-tap={Boolean(TARGET[shown.step]?.tap)} />
      <div ref={card} role="dialog" aria-label={t.tour.name} inert={away} className="tour-card">
        <div ref={bar} data-bar="" className="flex items-center justify-between gap-4 pl-5 pr-2 pt-2">
          {count > 0 ? (
            <div role="img" aria-label={t.tour.count({ step: count, of: TOUR_STEPS.length })} className="flex items-center gap-1.5">
              {TOUR_STEPS.map((item, index) => <span key={item} className="tour-dot" data-on={index < count} />)}
            </div>
          ) : <span />}
          <button type="button" onClick={() => onEnd(false)} className="tour-quiet">{t.tour.skip}</button>
        </div>
        <div ref={body} className="relative min-h-0 flex-1 overflow-x-hidden">
          {shown.from !== null && shown.from !== "reading" && shown.step !== "reading" && (
            <div key={`${shown.from}-out-${shown.step}`} data-pane="out" data-reverse={reverse} aria-hidden inert className="tour-pane">{say(shown.from)}</div>
          )}
          <div key={shown.step} ref={pane} data-pane="in" data-still={shown.from === null || shown.from === "reading"} data-reverse={reverse} className="tour-pane">{say(shown.step)}</div>
        </div>
      </div>
    </div>
  );
}
