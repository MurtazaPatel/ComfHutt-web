"use client";

import { CheckCircle2, ChevronDown, CircleMinus, TriangleAlert } from "lucide-react";
import { useId, useState } from "react";
import { useWords } from "@/lib/ask/words";
import type { GradePayload, GradingStep } from "../../lib/fg1/types";

const LOOK = {
  ok: { Icon: CheckCircle2, colour: "text-crux-green-dark" },
  warn: { Icon: TriangleAlert, colour: "text-crux-warning" },
  missing: { Icon: CircleMinus, colour: "text-crux-text-secondary" },
} as const;

export function StepStatus({ status }: Pick<GradingStep, "status">) {
  const t = useWords();
  const { Icon, colour } = LOOK[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-medium leading-5 ${colour}`}>
      <Icon className="h-4 w-4" aria-hidden="true" /> {t.steps.status[status]}
    </span>
  );
}

/** Everything that was read for the grade, closed until someone wants it. */
export function StepsReview({ payload }: { payload: GradePayload }) {
  const t = useWords();
  const id = useId();
  const [open, setOpen] = useState(false);
  const steps = payload.grading_steps;
  if (steps.length === 0) return null;
  const scored = payload.checks.filter((check) => check.state === "scored").length;
  return (
    <div className="border-t border-crux-border">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((now) => !now)}
        className="flex min-h-14 w-full flex-wrap items-center justify-between gap-x-4 px-5 py-2 text-left text-sm sm:px-7"
      >
        <span className="text-crux-text-secondary">{t.steps.scored({ scored, total: payload.checks.length })}</span>{" "}
        <span className="inline-flex items-center gap-1.5 font-medium text-crux-green-dark">
          {open ? t.steps.hide : t.steps.review}
          <ChevronDown aria-hidden className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
        </span>
      </button>
      <ol id={id} hidden={!open} className="divide-y divide-crux-border border-t border-crux-border">
        {steps.map((step, index) => (
          <li key={index} className="flex items-start justify-between gap-4 px-5 py-3.5 sm:px-7">
            <span className="min-w-0">
              <span className="block text-[13px] leading-5 text-crux-text-secondary">{step.label}</span>
              <span className="mt-0.5 block break-words text-sm leading-6 text-crux-text-primary first-letter:uppercase">{step.finding}</span>
            </span>
            <StepStatus status={step.status} />
          </li>
        ))}
      </ol>
    </div>
  );
}
