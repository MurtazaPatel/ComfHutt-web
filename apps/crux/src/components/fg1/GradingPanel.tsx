"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useWords } from "@/lib/ask/words";
import type { GradePayload } from "../../lib/fg1/types";
import { COLUMNS, FLOORS, LEAVE, letterWindows, planGrading, type GradingPlan } from "./grading-plan";
import { StepStatus } from "./StepsReview";

const SEEN_KEY_PREFIX = "crux:fg1:grade-seen:";
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

export interface GradingPanelProps {
  payload: GradePayload;
  /** Reveal the rest of the card. Called once, at once when there is nothing to play. */
  onComplete: (payload: GradePayload) => void;
  /** Use this to hide FeedbackSheet while the building is being read. */
  onPlayingChange?: (playing: boolean) => void;
  /** Neither is called when nothing was played. */
  onAnimationCompleted?: (projectId: string) => void;
  onAnimationSkipped?: (projectId: string) => void;
}

type Phase = "playing" | "leaving" | "gone";

/** Only the first time someone opens this project here, and only for someone who wants motion. */
function shouldPlay({ grading_steps, project }: GradePayload): boolean {
  if (grading_steps.length === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return window.localStorage.getItem(SEEN_KEY_PREFIX + project.project_id) !== "1";
  } catch {
    return true;
  }
}

function remember(projectId: string) {
  try {
    // A preference about this screen, never an identity.
    window.localStorage.setItem(SEEN_KEY_PREFIX + projectId, "1");
  } catch {
    // Private browsing can refuse storage. It then plays again next time.
  }
}

/** The lamp's whole way through the building, handed to the browser in one piece so a busy page cannot make it stumble. */
function carryLamp(lamp: HTMLElement | null, plan: GradingPlan): Animation | undefined {
  const house = lamp?.parentElement;
  if (!lamp?.animate || !house) return undefined;
  const { clientWidth: width, clientHeight: height } = house;
  const end = plan.letterAt;
  const spot = (row: number, share: number, at: number, opacity = 1): Keyframe => ({
    offset: Math.min(1, at / end),
    opacity,
    transform: `translate(${share * width}px, ${(FLOORS - row + 0.5) * (height / (FLOORS + 1))}px)`,
    easing: "ease-in-out",
  });
  const frames = [spot(0, -0.1, 0, 0)];
  plan.lit.forEach(({ row, from, to, at }, index) => {
    const columns = row === 0 ? plan.bays : COLUMNS;
    const next = plan.lit[index + 1]?.at ?? end - 200;
    // It climbs, then walks the floor. Every other floor the other way, as someone on the stairs would.
    const [start, stop] = row % 2 === 0 ? [from, to] : [to, from];
    frames.push(spot(row, start / columns, at + (next - at) * 0.15), spot(row, stop / columns, at + (next - at) * 0.85));
  });
  frames.push({ ...frames.at(-1)!, offset: 1, opacity: 0 });
  return lamp.animate(frames, { duration: end, fill: "both" });
}

/** The letter steps out of the windows and takes its own place in the card. */
function bringLetter(house: HTMLElement | null, place: { left: number; width: number } | null) {
  const letter = house?.closest("article")?.querySelector<HTMLElement>('[data-testid="grade-letter"]');
  if (!house || !letter?.animate || !place) return;
  const box = house.getBoundingClientRect();
  const own = letter.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(letter);
  const text = range.getBoundingClientRect();
  const floor = box.height / (FLOORS + 1);
  const scale = Math.min((floor * FLOORS) / (text.height * 0.73), (place.width * box.width) / COLUMNS / text.width);
  const x = box.left + ((place.left + place.width / 2) * box.width) / COLUMNS - (text.left + text.width / 2);
  const y = box.top + (floor * FLOORS) / 2 - (own.top + own.height / 2);
  const origin = `${text.left - own.left + text.width / 2}px 50%`;
  letter.animate(
    [
      { opacity: 0, transformOrigin: origin, transform: `translate(${x}px, ${y}px) scale(${scale})`, easing: "ease-out" },
      { opacity: 1, offset: 0.22, transformOrigin: origin, transform: `translate(${x}px, ${y}px) scale(${scale})`, easing: EASE },
      { opacity: 1, transformOrigin: origin, transform: "none" },
    ],
    { duration: LEAVE, fill: "backwards" },
  );
}

function Building({ plan, letter, lamp, leaving }: { leaving: boolean; plan: GradingPlan; letter: ReturnType<typeof letterWindows>; lamp: React.RefObject<HTMLSpanElement | null> }) {
  const at = (ms: number) => ({ animationDelay: `${Math.round(ms)}ms` });
  const row = (index: number): CSSProperties => ({ top: `${((FLOORS - index) / (FLOORS + 1)) * 100}%` });
  return (
    <div className="grade-house" style={{ "--bays": plan.bays } as CSSProperties}>
      <span className="grade-roof" />
      <div className="grade-inside">
        {plan.lit.map(({ row: index, from, to, status, at: start }, step) => {
          const columns = index === 0 ? plan.bays : COLUMNS;
          return (
            <span
              key={step}
              className="grade-floor grade-floor--read"
              // The light goes out from the ground up as the letter comes on. Without a letter it simply stays.
              style={{ ...row(index), left: `${(from / columns) * 100}%`, width: `${((to - from) / columns) * 100}%`, ...(letter && at(plan.letterAt + index * 45)) }}
              data-dims={letter ? "" : undefined}
            >
              <i data-status={status} style={{ ...at(start), transformOrigin: index % 2 === 0 ? "left" : "right" }} />
            </span>
          );
        })}
        <span ref={lamp} className="grade-lamp" />
        {letter?.rows.map((windows, floor) => (
          <span key={floor} className="grade-floor grade-letter" style={{ ...row(floor + 1), ...at(leaving ? 0 : plan.letterAt + 60 + floor * 65) }}>
            {windows.map((column) => <i key={column} style={{ left: `${(column / COLUMNS) * 100}%` }} />)}
          </span>
        ))}
        <span className="grade-wall" />
      </div>
      <span className="grade-ground" />
    </div>
  );
}

/**
 * The grading moment. It stands inside the grade card, where the letter will be, and never changes the size of
 * anything. It shows CRUX going through what is already on record: the real steps, in their real order.
 */
export function GradingPanel({ payload, onComplete, onPlayingChange, onAnimationCompleted, onAnimationSkipped }: GradingPanelProps) {
  const t = useWords();
  const [phase, setPhase] = useState<Phase>(() => (shouldPlay(payload) ? "playing" : "gone"));
  const [plan] = useState(() => planGrading(payload.grading_steps));
  const [now, setNow] = useState(0);
  const lamp = useRef<HTMLSpanElement>(null);
  const settle = useRef<() => void>(() => {});
  const told = useRef(false);
  const steps = payload.grading_steps;
  const letter = letterWindows(payload.display_mode === "lettered" ? payload.grade_letter : null);

  const latest = useRef({ payload, letter, onComplete, onPlayingChange, onAnimationCompleted, onAnimationSkipped });
  useLayoutEffect(() => {
    latest.current = { payload, letter, onComplete, onPlayingChange, onAnimationCompleted, onAnimationSkipped };
  });

  // Before the first paint: either it starts, or the grade is simply there.
  useLayoutEffect(() => {
    if (told.current) return;
    const { project_id: projectId } = latest.current.payload.project;
    const finish = (how: "nothing" | "completed" | "skipped") => {
      if (told.current) return;
      told.current = true;
      stop();
      if (how !== "nothing") {
        if (how === "completed") bringLetter(lamp.current?.parentElement ?? null, latest.current.letter);
        setPhase("leaving");
        latest.current.onPlayingChange?.(false);
        latest.current[how === "completed" ? "onAnimationCompleted" : "onAnimationSkipped"]?.(projectId);
      }
      latest.current.onComplete(latest.current.payload);
    };
    let stop = () => {};
    if (phase !== "playing") {
      finish("nothing");
      return;
    }

    remember(projectId);
    latest.current.onPlayingChange?.(true);
    const walk = carryLamp(lamp.current, plan);
    const timers = [
      ...plan.lit.slice(1).map(({ at }, index) => setTimeout(() => setNow(index + 1), at)),
      setTimeout(() => setNow(plan.lit.length), plan.letterAt),
      setTimeout(() => finish("completed"), plan.doneAt),
    ];
    // Escape, a tap, or starting to write: they have seen enough.
    const quiet = () => finish("skipped");
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") quiet(); };
    settle.current = quiet;
    document.addEventListener("keydown", onKey);
    document.addEventListener("input", quiet);
    stop = () => {
      timers.forEach(clearTimeout);
      walk?.cancel();
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("input", quiet);
    };
    return () => {
      stop();
      if (!told.current) latest.current.onPlayingChange?.(false);
    };
    // Once, when it opens. What it plays is fixed from then on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase !== "leaving") return;
    const timer = setTimeout(() => setPhase("gone"), LEAVE);
    return () => clearTimeout(timer);
  }, [phase]);

  if (phase === "gone") return null;

  const scored = t.steps.scored({ scored: payload.checks.filter((check) => check.state === "scored").length, total: payload.checks.length });
  const step = steps[now];
  return (
    // A tap ends it. The key for the same is Escape, so it needs no button. The page's status region speaks for it.
    <div aria-hidden data-testid="grading-moment" data-phase={phase} className="grade-moment" onClick={() => settle.current()}>
      <Building plan={plan} letter={letter} lamp={lamp} leaving={phase === "leaving"} />
      <div className="grade-words grid min-w-0 flex-1 content-start sm:self-center">
        {/* Every finding takes its place from the start, unseen, so the tallest decides the height and nothing moves. */}
        {steps.map((item, index) => (
          <div key={index} className="invisible col-start-1 row-start-1">
            <p>{item.label}</p>
            <p className="mt-1 grade-found">{item.finding}</p>
            <p className="mt-2 h-5" />
          </div>
        ))}
        <div className="col-start-1 row-start-1">
          {step ? (
            <>
              <p><span className="ask-sweep">{step.label}</span></p>
              <div key={now} className="grade-finding">
                <p className="mt-1 grade-found text-crux-text-primary first-letter:uppercase">{step.finding}</p>
                <p className="mt-2"><StepStatus status={step.status} /></p>
              </div>
            </>
          ) : (
            <p className="grade-finding grade-found text-crux-text-primary">{scored}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default GradingPanel;
