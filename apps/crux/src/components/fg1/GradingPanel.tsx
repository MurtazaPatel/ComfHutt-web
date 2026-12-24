"use client";

import {
  CheckCircle2,
  ChevronDown,
  CircleMinus,
  RotateCcw,
  SkipForward,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useWords } from "@/lib/ask/words";
import type { GradePayload, GradingStep } from "../../lib/fg1/types";

const REPLAY_KEY_PREFIX = "crux:fg1:grade-seen:";

export interface GradingPanelProps {
  payload: GradePayload;
  /** Reveal the grade below this panel. The panel never renders a grade itself. */
  onComplete: (payload: GradePayload) => void;
  /** Use this to hide FeedbackSheet while the reveal is playing. */
  onPlayingChange?: (playing: boolean) => void;
  onAnimationCompleted?: (projectId: string) => void;
  onAnimationSkipped?: (projectId: string) => void;
  className?: string;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window === "undefined"
      ? false
      : window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}

function StepStatus({ status }: Pick<GradingStep, "status">) {
  const t = useWords();
  if (status === "ok") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-crux-green-dark">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {t.steps.status.ok}
      </span>
    );
  }
  if (status === "warn") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-crux-warning">
        <TriangleAlert className="h-4 w-4" aria-hidden="true" /> {t.steps.status.warn}
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-crux-text-secondary">
      <CircleMinus className="h-4 w-4" aria-hidden="true" /> {t.steps.status.missing}
    </span>
  );
}

export function GradingPanel({
  payload,
  onComplete,
  onPlayingChange,
  onAnimationCompleted,
  onAnimationSkipped,
  className = "",
}: GradingPanelProps) {
  const t = useWords();
  const reducedMotion = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(0);
  const [complete, setComplete] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [canSkip, setCanSkip] = useState(false);
  const [expandedSteps, setExpandedSteps] = useState<ReadonlySet<number>>(new Set());
  const callbacks = useRef({
    onComplete,
    onPlayingChange,
    onAnimationCompleted,
    onAnimationSkipped,
  });
  const payloadRef = useRef(payload);
  const finishRef = useRef<((outcome: "completed" | "skipped") => void) | null>(null);

  useEffect(() => {
    callbacks.current = {
      onComplete,
      onPlayingChange,
      onAnimationCompleted,
      onAnimationSkipped,
    };
    payloadRef.current = payload;
  }, [payload, onComplete, onPlayingChange, onAnimationCompleted, onAnimationSkipped]);

  const stepsSignature = JSON.stringify(payload.grading_steps);

  useEffect(() => {
    const currentPayload = payloadRef.current;
    const steps = currentPayload.grading_steps;
    const projectId = currentPayload.project.project_id;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let cancelled = false;
    let finished = false;

    const clearTimers = () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };

    const rememberReplay = () => {
      try {
        window.localStorage.setItem(`${REPLAY_KEY_PREFIX}${projectId}`, "1");
      } catch {
        // Storage can be unavailable in private browsing; replay still works without it.
      }
    };

    const finish = (outcome: "completed" | "skipped", keepDetailsOpen = false) => {
      if (cancelled || finished) return;
      finished = true;
      clearTimers();
      setVisibleCount(steps.length);
      setComplete(true);
      setDetailsOpen(keepDetailsOpen);
      setCanSkip(false);
      rememberReplay();
      callbacks.current.onPlayingChange?.(false);
      if (outcome === "skipped") {
        callbacks.current.onAnimationSkipped?.(projectId);
      } else {
        callbacks.current.onAnimationCompleted?.(projectId);
      }
      callbacks.current.onComplete(currentPayload);
    };

    const later = (callback: () => void, delay: number) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        callback();
      }, delay);
      timers.add(timer);
    };

    finishRef.current = finish;

    if (steps.length === 0 || reducedMotion) {
      finish("completed", reducedMotion);
    } else {
      let replay = false;
      try {
        // This is a per-project UI preference, never an analytics or visitor identity.
        replay = window.localStorage.getItem(`${REPLAY_KEY_PREFIX}${projectId}`) === "1";
      } catch {
        replay = false;
      }

      const interval = replay
        ? Math.max(60, Math.floor(1200 / steps.length))
        : Math.min(600, Math.max(400, Math.floor(7000 / steps.length)));

      callbacks.current.onPlayingChange?.(true);
      let nextIndex = 0;
      const revealNext = () => {
        if (cancelled || finished) return;
        nextIndex += 1;
        setVisibleCount(nextIndex);
        if (nextIndex === steps.length) finish("completed");
        else later(revealNext, interval);
      };

      later(revealNext, interval);
      later(() => setCanSkip(true), 2000);
    }

    return () => {
      cancelled = true;
      clearTimers();
      if (finishRef.current === finish) finishRef.current = null;
      if (!finished) callbacks.current.onPlayingChange?.(false);
    };
  }, [payload.project.project_id, reducedMotion, stepsSignature]);

  const steps = payload.grading_steps;
  const scoredCount = payload.checks.filter((check) => check.state === "scored").length;
  const summary = t.steps.scored({ scored: scoredCount, total: payload.checks.length });

  const toggleStep = (index: number) => {
    setExpandedSteps((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  return (
    <section
      aria-label={complete ? t.steps.summaryLabel : t.steps.progressLabel}
      className={`surface-panel overflow-hidden ${className}`}
    >
      <div className="relative overflow-hidden border-b border-crux-border p-5 sm:p-6">
        {!complete && (
          <span
            aria-hidden="true"
            className="animate-shimmer pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-crux-green-tint to-transparent motion-reduce:animate-none"
          />
        )}
        <div className="relative flex min-h-11 flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="t-eyebrow text-crux-text-secondary">{t.card.chip}</p>
            <h2 className="mt-2 text-lg font-semibold text-crux-text-primary">
              {complete ? summary : t.steps.grading}
            </h2>
          </div>
          {complete ? (
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] px-3 text-sm font-medium text-crux-green-dark"
              aria-expanded={detailsOpen}
              aria-controls="fg1-grading-steps"
              onClick={() => setDetailsOpen((open) => !open)}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {detailsOpen ? t.steps.hide : t.steps.review}
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${detailsOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>
          ) : (
            <span className="text-sm text-crux-text-secondary" role="status" aria-live="polite">
              {steps.length === 0 ? t.steps.none : t.steps.progress({ shown: visibleCount, total: steps.length })}
            </span>
          )}
        </div>
      </div>

      {steps.length === 0 && complete && detailsOpen && (
        <p className="p-5 text-sm text-crux-text-secondary">
          {t.steps.noneToReview}
        </p>
      )}

      {detailsOpen && steps.length > 0 && (
        <ol id="fg1-grading-steps" className="divide-y divide-crux-border">
          {steps.slice(0, visibleCount).map((step, index) => {
            const expanded = expandedSteps.has(index);
            const findingId = `grading-finding-${index}`;
            return (
              <li key={`${step.check_id}-${step.label}-${index}`}>
                <button
                  type="button"
                  className="flex min-h-11 w-full items-start gap-3 px-5 py-4 text-left sm:px-6"
                  aria-expanded={expanded}
                  aria-controls={findingId}
                  onClick={() => toggleStep(index)}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-crux-text-primary">{step.label}</span>
                    <span className="mt-1 block text-xs text-crux-text-secondary">
                      {expanded ? t.steps.hideFinding : t.steps.viewFinding}
                    </span>
                  </span>
                  <StepStatus status={step.status} />
                  <ChevronDown
                    className={`mt-0.5 h-4 w-4 shrink-0 text-crux-text-secondary transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
                {expanded && (
                  <div id={findingId} className="bg-crux-bg-secondary px-5 pb-5 pt-1 sm:px-6">
                    <p className="max-w-[65ch] text-sm leading-6 text-crux-text-secondary">{step.finding}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {!complete && canSkip && (
        <div className="border-t border-crux-border p-3">
          <button
            type="button"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-control)] px-4 text-sm font-medium text-crux-green-dark"
            onClick={() => finishRef.current?.("skipped")}
          >
            <SkipForward className="h-4 w-4" aria-hidden="true" /> {t.steps.skip}
          </button>
        </div>
      )}
    </section>
  );
}

export default GradingPanel;
