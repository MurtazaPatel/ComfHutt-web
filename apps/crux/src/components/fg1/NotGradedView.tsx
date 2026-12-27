"use client";

import type { ReactNode } from "react";
import type { GradePayload } from "../../lib/fg1/types";
import { CheckList } from "./CheckList";
import { CHECK_ORDER } from "./format";
import { useWords } from "@/lib/ask/words";
import { recordsRead } from "@/lib/fg1/result";
import NotifyForm from "./NotifyForm";
import type { NotifySubmit } from "./NotifyForm";
import { Registration } from "./Registration";

export interface NotGradedViewProps {
  payload: GradePayload;
  onSubmitNotify: NotifySubmit;
  onNotify?: (projectId?: string) => void;
  /** Shown after the reason, such as where to start. */
  afterSummary?: ReactNode;
  className?: string;
}

export function NotGradedView({
  payload,
  onSubmitNotify,
  onNotify,
  afterSummary,
  className = "",
}: NotGradedViewProps) {
  const t = useWords();
  const { project } = payload;
  const checks = CHECK_ORDER.flatMap((id) => payload.checks.filter((check) => check.check_id === id));
  const scored = checks.filter((check) => check.state === "scored");
  const waiting = checks.filter((check) => check.state !== "scored");
  const location = [project.area, project.district].filter(Boolean).join(", ");

  return (
    <section data-ask="" data-ask-project={project.project_id} aria-label={t.card.notGradedLabel} className={`bg-crux-bg-primary px-5 py-8 text-crux-text-primary sm:px-8 ${className}`}>
      <div className="mx-auto max-w-2xl">
        <span className="crux-chip">{t.card.chip}</span>
        <h1 className="t-h3 mt-5">{t.card.notGradedTitle}</h1>
        <p className="t-lead mt-4 max-w-[60ch] text-crux-text-secondary">
          {payload.not_graded_reason ??
            t.card.notGradedReason}
        </p>

        {scored.length > 0 && waiting.length > 0 && (
          <div className="mt-5 text-[15px] leading-6">
            <p className="font-medium">{t.card.waitsFor({ scored: scored.length, waiting: waiting.length })}</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-crux-text-secondary">
              {waiting.map((check) => <li key={check.check_id}><strong className="font-medium text-crux-text-primary">{check.name}:</strong> {check.reason ?? (check.state === "coming_soon" ? t.ready.checkComing : t.ready.checkTooLittle)}</li>)}
            </ul>
          </div>
        )}

        <section className="surface-card mt-6 p-5 sm:p-6" aria-labelledby="not-graded-project">
          <h2 id="not-graded-project" className="text-lg font-semibold">
            {project.name || t.card.identityUnavailable}
          </h2>
          <dl className="mt-4 space-y-3 text-sm leading-6">
            {project.promoter_name && (
              <div>
                <dt className="text-crux-text-muted">{t.card.builder}</dt>
                <dd>{project.promoter_name}</dd>
              </div>
            )}
            {location && (
              <div>
                <dt className="text-crux-text-muted">{t.card.location}</dt>
                <dd>{location}</dd>
              </div>
            )}
            {project.rera_registration && (
              <div>
                <dt className="text-crux-text-muted">{t.card.registration}</dt>
                <dd className="t-num break-words"><Registration code={project.rera_registration} /></dd>
              </div>
            )}
          </dl>
        </section>

        {afterSummary}

        {scored.length > 0 && (
          <section className="mt-7" aria-labelledby="scored-checks">
            <h2 id="scored-checks" className="text-xl font-semibold">{t.card.scoredSoFar}</h2>
            <p className="mb-4 mt-2 text-sm leading-6 text-crux-text-secondary">{t.card.scoredSoFarLead}</p>
            <CheckList checks={scored} projectId={project.project_id} />
          </section>
        )}

        <section className="surface-card mt-5 p-5 sm:p-6" aria-labelledby="notify-title">
          <h2 id="notify-title" className="text-lg font-semibold">
            {t.card.keepTitle}
          </h2>
          <p className="mt-2 text-sm leading-6 text-crux-text-secondary">
            {t.card.keepLead}
          </p>
          <NotifyForm
            className="mt-5"
            projectId={project.project_id}
            onSubmit={onSubmitNotify}
            onNotify={onNotify}
          />
        </section>

        <p className="mt-5 text-sm text-crux-text-secondary">
          {recordsRead(payload, t)}
        </p>
      </div>
    </section>
  );
}

export default NotGradedView;
