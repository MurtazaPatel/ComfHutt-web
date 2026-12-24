"use client";

import { ChevronDown, ExternalLink, FileCheck2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { ReactNode } from "react";
import type { CheckCode, GradePayload, PayloadCheck } from "../../lib/fg1/types";
import {
  CHECK_ORDER,
  confidenceExplanation,
  confidenceLabel,
  formatDate,
  formatNumber,
  safeHttpUrl,
} from "./format";
import NotGradedView from "./NotGradedView";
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
  className?: string;
}

function stateLabel(check: PayloadCheck): string {
  if (check.state === "scored") return "Scored";
  if (check.state === "coming_soon") return "Coming soon";
  return "Not assessed";
}

function FactRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:gap-5">
      <dt className="text-sm text-crux-text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-sm leading-6 text-crux-text-primary">{children}</dd>
    </div>
  );
}

function Pillar({
  name,
  score,
  checksScored,
}: {
  name: string;
  score: number | null;
  checksScored: number;
}) {
  return (
    <div className="border-t border-crux-border pt-4">
      <p className="t-eyebrow text-crux-text-secondary">{name}</p>
      <p className="mt-2 text-lg font-semibold text-crux-text-primary">
        {score === null ? "Not assessed" : <span className="t-num">{Math.round(score)}/100</span>}
      </p>
      <p className="mt-1 text-xs text-crux-text-secondary">{checksScored} {checksScored === 1 ? "check" : "checks"} scored</p>
    </div>
  );
}

function CheckCard({
  check,
  expanded,
  onToggle,
}: {
  check: PayloadCheck;
  expanded: boolean;
  onToggle: () => void;
}) {
  const contentId = `check-${check.check_id}-details`;
  return (
    <li>
      <button
        type="button"
        className="flex min-h-11 w-full items-start gap-3 px-5 py-4 text-left sm:px-6"
        aria-expanded={expanded}
        aria-controls={contentId}
        aria-label={`${check.check_id} ${check.name}: ${stateLabel(check)}`}
        onClick={onToggle}
      >
        <span className="t-num flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-crux-bg-secondary text-sm text-crux-text-primary">
          {check.check_id}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-crux-text-primary">{check.name}</span>
            <span className="text-xs text-crux-text-secondary">{stateLabel(check)}</span>
          </span>
          <span className="mt-1 block text-sm leading-6 text-crux-text-secondary">{check.headline}</span>
        </span>
        {check.state === "scored" && check.score !== null && (
          <span className="t-num shrink-0 text-sm font-semibold text-crux-text-primary">{Math.round(check.score)}</span>
        )}
        <ChevronDown
          className={`mt-1 h-5 w-5 shrink-0 text-crux-text-secondary transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {expanded && (
        <div id={contentId} className="bg-crux-bg-secondary px-5 py-5 sm:px-6">
          <h3 className="text-sm font-semibold text-crux-text-primary">Why this result</h3>
          <p className="mt-2 max-w-[68ch] text-sm leading-6 text-crux-text-secondary">
            {check.reason ?? check.headline}
          </p>
          <div className="mt-4 border-t border-crux-border pt-4">
            <p className="text-sm font-medium text-crux-text-primary">{confidenceLabel(check.confidence)}</p>
            <p className="mt-1 max-w-[65ch] text-xs leading-5 text-crux-text-secondary">{confidenceExplanation}</p>
          </div>
          <div className="mt-4">
            <h4 className="text-sm font-semibold text-crux-text-primary">Sources</h4>
            {check.sources.length > 0 ? (
              <ul className="mt-2 space-y-4">
                {check.sources.map((source) => {
                  const href = safeHttpUrl(source.url);
                  return (
                    <li key={`${source.name}-${source.as_of ?? "unknown"}`} className="text-sm leading-6">
                      <p className="text-crux-text-secondary">{source.credit}</p>
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex min-h-11 items-center gap-2 font-medium text-crux-green-dark underline underline-offset-4"
                        >
                          {source.name} <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      ) : (
                        <p className="mt-1 text-crux-text-primary">{source.name}</p>
                      )}
                      {source.as_of && (
                        <p className="text-xs text-crux-text-secondary">Data as of {formatDate(source.as_of)}</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-crux-text-secondary">No source links were included for this check.</p>
            )}
          </div>
        </div>
      )}
    </li>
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
  className = "",
}: GradeViewProps) {
  const [expandedChecks, setExpandedChecks] = useState<ReadonlySet<CheckCode>>(new Set());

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

  const toggleCheck = (checkId: CheckCode) => {
    setExpandedChecks((current) => {
      const next = new Set(current);
      if (next.has(checkId)) {
        next.delete(checkId);
      } else {
        next.add(checkId);
        onCheckExpanded?.(checkId);
      }
      return next;
    });
  };

  const reraTiming = (() => {
    if (facts?.months_to_rera_date === null || facts?.months_to_rera_date === undefined) {
      return null;
    }
    const months = facts.months_to_rera_date;
    if (months > 0) return `${Math.round(months)} months left`;
    if (months < 0) return `${Math.abs(Math.round(months))} months past the RERA completion date`;
    return "Around the RERA completion date";
  })();

  return (
    <article className={`bg-crux-bg-primary text-crux-text-primary ${className}`}>
      <header className="surface-panel overflow-hidden">
        <div className="bg-crux-green-tint p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-3">
            <span className="crux-chip">CRUX Preview</span>
            <span className="text-xs font-medium text-crux-green-deep">Preview, not a valuation</span>
          </div>
          <h1 className="t-h3 mt-5">{project.name}</h1>
          <p className="mt-2 text-sm leading-6 text-crux-green-deep">
            {[project.promoter_name, location].filter(Boolean).join(" · ") || "Project identity in the public record"}
          </p>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-5">
            <div>
              {payload.display_mode === "scorecard" ? (
                <p className="text-2xl font-semibold tracking-tight text-crux-green-deep">
                  Scorecard, {scoredCount} of 7 checks
                </p>
              ) : (
                <p data-testid="grade-letter" className="text-6xl font-bold leading-none tracking-tight" style={{ color: gradeBand(payload.grade_letter).fg }}>
                  {payload.grade_letter ?? "Grade unavailable"}
                </p>
              )}
              <p className="t-eyebrow mt-3 text-crux-green-deep">
                {payload.overall.output_level} result
              </p>
            </div>
            <FileCheck2 className="h-10 w-10 text-crux-green-dark" aria-hidden="true" />
          </div>
          <p className="mt-5 max-w-[62ch] text-base leading-7 text-crux-green-deep">{payload.overall.summary}</p>
          <p className="mt-3 text-sm text-crux-green-deep">{confidenceLabel(payload.overall.confidence)}</p>
          <p className="mt-4 text-sm font-medium text-crux-green-deep">
            Records last checked {formatDate(payload.records_checked_at)}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-5 p-5 sm:p-7">
          <Pillar
            name="Safety"
            score={payload.pillars.safety.score}
            checksScored={payload.pillars.safety.checks_scored}
          />
          <Pillar
            name="Worth"
            score={payload.pillars.worth.score}
            checksScored={payload.pillars.worth.checks_scored}
          />
        </div>
        {actions && <div className="border-t border-crux-border p-5 sm:p-7">{actions}</div>}
      </header>

      <section className="surface-card mt-5 p-5 sm:p-7" aria-labelledby="property-facts">
        <h2 id="property-facts" className="text-xl font-semibold">
          Property facts
        </h2>
        <p className="mt-2 text-sm text-crux-text-secondary">Source: GujRERA public records</p>
        <dl className="mt-3 divide-y divide-crux-border">
          <FactRow label="Project name">{project.name || "Not available"}</FactRow>
          <FactRow label="Builder">{project.promoter_name ?? "Not available"}</FactRow>
          <FactRow label="Area and district">{location || "Not available"}</FactRow>
          <FactRow label="GujRERA registration">
            {project.rera_registration ? (
              <>
                <span className="t-num">{project.rera_registration}</span>
                {reraHref && (
                  <a
                    href={reraHref}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 flex min-h-11 w-fit items-center gap-2 font-medium text-crux-green-dark underline underline-offset-4"
                  >
                    Open GujRERA record <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </>
            ) : (
              "Not available"
            )}
          </FactRow>
          <FactRow label="Project type">{project.project_type ?? "Not available"}</FactRow>
          <FactRow label="GujRERA status">{project.gujrera_status ?? "Not available"}</FactRow>
          <FactRow label="RERA completion date">
            {formatDate(project.rera_completion_date)}
            {reraTiming && <span className="mt-1 block text-crux-text-secondary">{reraTiming}</span>}
          </FactRow>
          <FactRow label="Units and booked share">
            {project.total_units === null && facts?.booked_units == null && facts?.booked_share == null
              ? "Not available"
              : `${facts?.booked_units ?? "Not available"} booked of ${project.total_units ?? "Not available"} units${
                  facts?.booked_share != null ? ` (${Math.round(facts.booked_share * 100)}% booked)` : ""
                }`}
          </FactRow>
          <FactRow label="Carpet-area range">
            {facts?.unit_carpet_sqft
              ? `${formatNumber(facts.unit_carpet_sqft.min)}–${formatNumber(facts.unit_carpet_sqft.max)} sq ft`
              : "Not available"}
          </FactRow>
          <FactRow label="Recorded price">
            {facts?.price ? (
              <>
                <span className="t-num">₹{formatNumber(facts.price.per_sqft)}/sq ft</span>
                <span className="mt-1 block text-crux-text-secondary">
                  Price as of {formatDate(facts.price.as_of)} · {facts.price.basis === "unbooked" ? "Unbooked units" : "Booked units"}
                </span>
              </>
            ) : (
              "Not available"
            )}
          </FactRow>
        </dl>
      </section>

      {neighbourhood && (
        <section className="surface-card mt-5 p-5 sm:p-7" aria-labelledby="neighbourhood-facts">
          <h2 id="neighbourhood-facts" className="text-xl font-semibold">
            Nearby essentials
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Shops", value: neighbourhood.shops },
              { label: "Schools", value: neighbourhood.schools },
              { label: "Hospitals", value: neighbourhood.hospitals },
            ].map(({ label, value }) => (
              <div key={label} className="border-t border-crux-border pt-3">
                <dt className="text-sm text-crux-text-muted">{label}</dt>
                <dd className="t-num mt-2 text-xl font-semibold">{value === null ? "Not available" : formatNumber(value)}</dd>
              </div>
            ))}
            <div className="border-t border-crux-border pt-3">
              <dt className="text-sm text-crux-text-muted">Nearest metro</dt>
              <dd className="t-num mt-2 text-xl font-semibold">
                {neighbourhood.transit_metro_minutes === null ? "Not available" : `${neighbourhood.transit_metro_minutes} min`}
              </dd>
            </div>
          </dl>
          {neighbourhood.as_of && (
            <p className="mt-4 text-xs text-crux-text-secondary">Map data as of {formatDate(neighbourhood.as_of)}</p>
          )}
        </section>
      )}

      <section className="mt-7" aria-labelledby="seven-checks">
        <div className="mb-4">
          <h2 id="seven-checks" className="text-xl font-semibold">
            The seven checks
          </h2>
          <p className="mt-2 text-sm leading-6 text-crux-text-secondary">Tap a check to read its reason, evidence confidence and sources.</p>
        </div>
        <ol className="surface-card divide-y divide-crux-border overflow-hidden">
          {orderedChecks.map((check) => (
            <CheckCard
              key={check.check_id}
              check={check}
              expanded={expandedChecks.has(check.check_id)}
              onToggle={() => toggleCheck(check.check_id)}
            />
          ))}
        </ol>
      </section>

      <section className="surface-card mt-5 p-5 sm:p-7" aria-labelledby="could-not-check">
        <h2 id="could-not-check" className="text-xl font-semibold">
          What we couldn’t check yet and why
        </h2>
        {unavailableChecks.length === 0 && partlyChecked.length === 0 && missingFindings.length === 0 ? (
          <p className="mt-3 text-sm leading-6 text-crux-text-secondary">No additional evidence gaps were listed in this record.</p>
        ) : (
          <ul className="mt-3 list-disc space-y-3 pl-5 text-sm leading-6 text-crux-text-secondary">
            {unavailableChecks.map((check) => (
              <li key={check.check_id}>
                <strong className="font-medium text-crux-text-primary">{check.name}:</strong>{" "}
                {check.reason ?? (check.state === "coming_soon" ? "This check is not available yet." : "The available records were not enough to assess it.")}
              </li>
            ))}
            {partlyChecked.map((check) => (
              <li key={check.check_id}>
                <strong className="font-medium text-crux-text-primary">{check.name}, scored but not fully checked:</strong>{" "}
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
        <p className="mt-2 text-sm text-crux-text-secondary">CRUX Preview, not a valuation.</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          <Link className="inline-flex min-h-11 items-center font-medium text-crux-green-dark underline underline-offset-4" href={methodologyHref}>
            How CRUX grades
          </Link>
          <Link className="inline-flex min-h-11 items-center font-medium text-crux-green-dark underline underline-offset-4" href={disclaimerHref}>
            Read the disclaimer
          </Link>
        </div>
      </footer>
    </article>
  );
}

export default GradeView;
