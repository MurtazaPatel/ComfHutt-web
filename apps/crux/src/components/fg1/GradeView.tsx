"use client";

import { ExternalLink, FileCheck2 } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { CheckCode, GradePayload, PayloadCheck } from "../../lib/fg1/types";
import {
  CHECK_ORDER,
  confidenceLabel,
  countsShops,
  dateInNumber,
  formatCarpet,
  formatDate,
  formatNumber,
  safeHttpUrl,
  asFiled,
} from "./format";
import { CheckList } from "./CheckList";
import NotGradedView from "./NotGradedView";
import { Registration } from "./Registration";
import { StepsReview } from "./StepsReview";
import { AskAbout } from "@/components/ask/AskAbout";
import { gradedOn, recordsRead } from "@/lib/fg1/result";
import { useWords } from "@/lib/ask/words";
import { ITEM_NAMES } from "@/lib/ask/item-names";
import { gradeBand } from "@/lib/grade";
import type { NotifySubmit } from "./NotifyForm";

export interface GradeViewProps {
  payload: GradePayload;
  onSubmitNotify: NotifySubmit;
  onNotify?: (projectId?: string) => void;
  onCheckExpanded?: (checkId: CheckCode) => void;
  methodologyHref?: string;
  disclaimerHref?: string;
  /** Optional share actions placed beside the summary. */
  actions?: ReactNode;
  /** Shown between the result and its facts, such as where to start. */
  afterSummary?: ReactNode;
  /** The grading moment. It plays in the place of the result, and the card is its full size from the first frame. */
  moment?: ReactNode;
  /** The moment is still playing: the result is laid out but not yet shown, read out or reachable. */
  arriving?: boolean;
  className?: string;
}

/** A legal reason that says where we searched, then what is not covered (backend payload/build.ts). It is a result, not a check left undone. */
const SEARCHED = /^(?:Searched|અહીં શોધ કરી): /;

function FactRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:gap-5">
      <dt className="text-sm text-crux-text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-sm leading-6 text-crux-text-primary">{children}</dd>
    </div>
  );
}

function Pillar({
  pillar,
  score,
  checksScored,
  projectId,
}: {
  projectId: string;
  pillar: "safety" | "worth";
  score: number | null;
  checksScored: number;
}) {
  const t = useWords();
  const name = t.card[pillar];
  return (
    <div className="group/ask relative border-t border-crux-border pt-4">
      <AskAbout label={score === null ? t.card.askPillarNone({ pillar: name }) : t.card.askPillar({ pillar: name, score: Math.round(score) })} about={{ type: "item", name: ITEM_NAMES[pillar] }} projectId={projectId} className="absolute right-0 top-1 -mr-3 hover:bg-crux-green-tint max-sm:static max-sm:-ml-3 max-sm:mr-0 max-sm:justify-start" />
      <p className="t-eyebrow text-crux-text-secondary">{name}</p>
      <p className="mt-2 text-lg font-semibold text-crux-text-primary">
        {score === null ? t.card.notAssessed : <span className="t-num">{Math.round(score)}/100</span>}
      </p>
      <p className="mt-1 text-xs text-crux-text-secondary">{t.card.checksScored({ count: checksScored })}</p>
    </div>
  );
}

export function GradeView({
  payload,
  onSubmitNotify,
  onNotify,
  onCheckExpanded,
  methodologyHref = "/methodology",
  disclaimerHref = "/disclaimer",
  actions,
  afterSummary,
  moment,
  arriving = false,
  className = "",
}: GradeViewProps) {
  const t = useWords();
  if (payload.display_mode === "not_graded") {
    return (
      <NotGradedView
        payload={payload}
        onSubmitNotify={onSubmitNotify}
        onNotify={onNotify}
        className={className}
      />
    );
  }

  const { project, facts, neighbourhood } = payload;
  const orderedChecks = CHECK_ORDER.map((id) => payload.checks.find((check) => check.check_id === id)).filter(
    (check): check is PayloadCheck => Boolean(check),
  );
  const scoredCount = orderedChecks.filter((check) => check.state === "scored").length;
  const unavailableChecks = orderedChecks.filter((check) => check.state !== "scored");
  // A score can still rest on an unfinished search or a neutral starting point: those belong in the gaps section too.
  const partlyChecked = orderedChecks.filter((check) => check.state === "scored" && check.reason);
  const missingFindings = payload.grading_steps.filter((step) => step.status === "missing");
  const location = [project.area, project.district].filter(Boolean).join(", ");
  const reraHref = safeHttpUrl(facts?.rera_source_url ?? null);

  const reraTiming = (() => {
    if (facts?.months_to_rera_date === null || facts?.months_to_rera_date === undefined) {
      return null;
    }
    const months = facts.months_to_rera_date;
    if (months > 0) return t.card.monthsLeft({ months: Math.round(months), graded: formatDate(payload.graded_at, t) });
    return months < 0 ? t.card.monthsPast({ months: Math.abs(Math.round(months)) }) : t.card.dueNow;
  })();

  const secondDate = project.gujrera_status?.toLowerCase() === "completed" ? null : dateInNumber(project.rera_registration, project.rera_completion_date);
  const shops = countsShops(project.project_type);

  const rest = { className: "grade-part", "data-hidden": arriving, inert: arriving };

  return (
    <article data-ask="" data-ask-project={project.project_id} className={`bg-crux-bg-primary text-crux-text-primary ${className}`}>
      <header className="surface-panel relative isolate overflow-hidden">
        {moment && <span aria-hidden className="grade-part absolute inset-0 -z-10 bg-crux-green-tint" data-hidden={!arriving} />}
        <div className="bg-crux-green-tint p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-3">
            <span className="crux-chip">{t.card.chip}</span>
            <span className="text-xs font-medium text-crux-green-deep">{t.card.notValuation}</span>
          </div>
          <h1 className="t-h3 mt-5">{project.name}</h1>
          <p className="mt-2 text-sm leading-6 text-crux-green-deep">
            {[project.promoter_name, location].filter(Boolean).join(" · ") || t.card.noIdentity}
          </p>

          {moment && <div className="relative z-10"><div className="absolute inset-x-0 top-6">{moment}</div></div>}
          <div {...rest} className="grade-result">
          <div className="mt-6 flex flex-wrap items-end justify-between gap-5">
            <div data-tour={payload.display_mode === "lettered" ? "grade" : undefined} className="group/ask">
              <div className="flex flex-wrap items-center gap-x-3">
              {payload.display_mode === "scorecard" ? (
                <p className="grade-part text-2xl font-semibold tracking-tight text-crux-green-deep">
                  {t.card.scorecard({ scored: scoredCount })}
                </p>
              ) : (
                <p data-testid="grade-letter" className="text-6xl font-bold leading-none tracking-tight" style={{ color: gradeBand(payload.grade_letter).fg }}>
                  {payload.grade_letter ?? t.card.gradeUnavailable}
                </p>
              )}
              <AskAbout label={payload.display_mode === "lettered" && payload.grade_letter ? t.card.askGrade({ letter: payload.grade_letter, project: project.name }) : t.card.askScorecard({ scored: scoredCount, project: project.name })} about={{ type: "item", name: "CRUX Grade" }} projectId={project.project_id} className="grade-part" />
              </div>
              <p className="grade-part t-eyebrow mt-3 text-crux-green-deep">
                {t.card.level[payload.overall.output_level]}
              </p>
            </div>
            <FileCheck2 className="grade-part h-10 w-10 text-crux-green-dark" aria-hidden="true" />
          </div>
          <p className="grade-part mt-5 max-w-[62ch] text-base leading-7 text-crux-green-deep">{payload.overall.summary}</p>
          <p className="grade-part mt-3 text-sm text-crux-green-deep">{confidenceLabel(payload.overall.confidence, t)}</p>
          <p className="grade-part mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-crux-green-deep">
            <span>{gradedOn(payload, t)}</span>
            <span>{recordsRead(payload, t)}</span>
          </p>
          </div>
        </div>
        <div {...rest}>
        <div className="grid grid-cols-2 gap-5 p-5 sm:p-7">
          <Pillar
            projectId={project.project_id}
            pillar="safety"
            score={payload.pillars.safety.score}
            checksScored={payload.pillars.safety.checks_scored}
          />
          <Pillar
            projectId={project.project_id}
            pillar="worth"
            score={payload.pillars.worth.score}
            checksScored={payload.pillars.worth.checks_scored}
          />
        </div>
        <StepsReview payload={payload} />
        {actions && <div className="border-t border-crux-border p-5 sm:p-7">{actions}</div>}
        </div>
      </header>

      <div {...rest}>
      {afterSummary}

      <section className="surface-card mt-5 p-5 sm:p-7" aria-labelledby="property-facts">
        <h2 id="property-facts" className="text-xl font-semibold">
          {t.card.factsTitle}
        </h2>
        <p className="mt-2 text-sm text-crux-text-secondary">{t.card.factsSource}</p>
        <dl className="mt-3 divide-y divide-crux-border">
          <FactRow label={t.card.projectName}>{project.name || t.common.notAvailable}</FactRow>
          <FactRow label={t.card.builder}>{project.promoter_name ?? t.common.notAvailable}</FactRow>
          <FactRow label={t.card.area}>{location || t.common.notAvailable}</FactRow>
          <FactRow label={t.card.registration}>
            {project.rera_registration ? (
              <>
                <span className="t-num"><Registration code={project.rera_registration} /></span>
                {reraHref && (
                  <a
                    href={reraHref}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 flex min-h-11 w-fit items-center gap-2 font-medium text-crux-green-dark underline underline-offset-4"
                  >
                    {t.card.openRecord} <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span className="sr-only"> {t.common.opensNewTab}</span>
                  </a>
                )}
              </>
            ) : (
              t.common.notAvailable
            )}
          </FactRow>
          <FactRow label={t.card.projectType}>{asFiled(project.project_type, t)}</FactRow>
          <FactRow label={t.card.status}>{asFiled(project.gujrera_status, t)}</FactRow>
          <FactRow label={t.card.completion}>
            {formatDate(project.rera_completion_date, t)}
            {reraTiming && <span className="mt-1 block text-crux-text-secondary">{reraTiming}</span>}
            {secondDate && <span className="mt-1 block text-crux-text-secondary">{t.card.otherDate({ date: formatDate(secondDate, t) })}</span>}
          </FactRow>
          <FactRow label={t.card.units}>
            {project.total_units === null && facts?.booked_units == null && facts?.booked_share == null
              ? t.common.notAvailable
              : t.card.unitsBooked({
                  booked: String(facts?.booked_units ?? t.common.notAvailable),
                  total: String(project.total_units ?? t.common.notAvailable),
                  percent: facts?.booked_share == null ? null : Math.round(facts.booked_share * 100),
                })}
            {shops && project.total_units !== null && <span className="mt-1 block text-crux-text-secondary">{t.card.shopsCounted}</span>}
          </FactRow>
          <FactRow label={t.card.carpet}>
            {facts?.unit_carpet_sqft
              ? formatCarpet(facts.unit_carpet_sqft, t)
              : t.common.notAvailable}
            {shops && facts?.unit_carpet_sqft && <span className="mt-1 block text-crux-text-secondary">{t.card.carpetByType}</span>}
          </FactRow>
          <FactRow label={t.card.price}>
            {facts?.price ? (
              <>
                <span className="t-num">{t.card.pricePerSqft({ price: `₹${formatNumber(facts.price.per_sqft)}` })}</span>
                <span className="mt-1 block text-crux-text-secondary">
                  {(facts.price.basis === "unbooked" ? t.card.priceUnbooked : t.card.priceBooked)({ date: formatDate(facts.price.as_of, t), homes: facts.price.covers === "homes" })}
                  {facts.price.covers ? ` · ${facts.price.covers === "homes" ? t.card.priceHomesOnly : t.card.priceShopsOnly}` : null}
                </span>
              </>
            ) : (
              t.common.notAvailable
            )}
          </FactRow>
        </dl>
      </section>

      {neighbourhood && (
        <section className="surface-card mt-5 p-5 sm:p-7" aria-labelledby="neighbourhood-facts">
          <h2 id="neighbourhood-facts" className="text-xl font-semibold">
            {t.card.nearbyTitle}
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: t.card.shops, value: neighbourhood.shops },
              { label: t.card.schools, value: neighbourhood.schools },
              { label: t.card.hospitals, value: neighbourhood.hospitals },
            ].map(({ label, value }) => (
              <div key={label} className="border-t border-crux-border pt-3">
                <dt className="text-sm text-crux-text-muted">{label}</dt>
                <dd className="t-num mt-2 text-xl font-semibold">{value === null ? t.common.notAvailable : formatNumber(value)}</dd>
              </div>
            ))}
            <div className="border-t border-crux-border pt-3">
              <dt className="text-sm text-crux-text-muted">{t.card.metro}</dt>
              <dd className="t-num mt-2 text-xl font-semibold">
                {neighbourhood.transit_metro_minutes === null ? t.common.notAvailable : t.card.minutes({ minutes: neighbourhood.transit_metro_minutes })}
              </dd>
            </div>
          </dl>
          {neighbourhood.as_of && (
            <p className="mt-4 text-xs text-crux-text-secondary">{t.card.mapDate({ date: formatDate(neighbourhood.as_of, t) })}</p>
          )}
        </section>
      )}

      <section className="mt-7" aria-labelledby="seven-checks">
        <div className="mb-4">
          <h2 id="seven-checks" className="text-xl font-semibold">
            {t.card.checksTitle}
          </h2>
          <p className="mt-2 text-sm leading-6 text-crux-text-secondary">{t.card.checksLead}</p>
        </div>
        <CheckList checks={orderedChecks} projectId={project.project_id} onCheckExpanded={onCheckExpanded} />
      </section>

      <section className="surface-card mt-5 p-5 sm:p-7" aria-labelledby="could-not-check">
        <h2 id="could-not-check" className="text-xl font-semibold">
          {t.card.gapsTitle}
        </h2>
        {unavailableChecks.length === 0 && partlyChecked.length === 0 && missingFindings.length === 0 ? (
          <p className="mt-3 text-sm leading-6 text-crux-text-secondary">{t.card.noGaps}</p>
        ) : (
          <ul className="mt-3 list-disc space-y-3 pl-5 text-sm leading-6 text-crux-text-secondary">
            {unavailableChecks.map((check) => (
              <li key={check.check_id}>
                <strong className="font-medium text-crux-text-primary">{check.name}:</strong>{" "}
                {check.reason ?? (check.state === "coming_soon" ? t.ready.checkComing : t.ready.checkTooLittle)}
              </li>
            ))}
            {partlyChecked.map((check) => (
              <li key={check.check_id}>
                <strong className="font-medium text-crux-text-primary">{(SEARCHED.test(check.reason ?? "") ? t.card.searched : t.card.partly)({ check: check.name })}</strong>{" "}
                {check.reason}
              </li>
            ))}
            {missingFindings.map((step, index) => (
              <li key={`${step.check_id}-${step.label}-${index}`}>
                <strong className="font-medium text-crux-text-primary">{step.label}:</strong> {step.finding}
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="mt-6 border-t border-crux-border py-5">
        <p className="text-sm leading-6 text-crux-text-secondary">{Array.isArray(payload.attribution) ? payload.attribution.join(" · ") : payload.attribution}</p>
        <p className="mt-2 text-sm text-crux-text-secondary">{t.common.preview}</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          <Link className="inline-flex min-h-11 items-center font-medium text-crux-green-dark underline underline-offset-4" href={methodologyHref}>
            {t.common.method}{t.language.onlyEnglish && <span className="ml-1.5 text-[13px] font-normal">{t.language.onlyEnglish}</span>}
          </Link>
          <Link className="inline-flex min-h-11 items-center font-medium text-crux-green-dark underline underline-offset-4" href={disclaimerHref}>
            {t.card.readDisclaimer}{t.language.onlyEnglish && <span className="ml-1.5 text-[13px] font-normal">{t.language.onlyEnglish}</span>}
          </Link>
        </div>
      </footer>
      </div>
    </article>
  );
}

export default GradeView;
