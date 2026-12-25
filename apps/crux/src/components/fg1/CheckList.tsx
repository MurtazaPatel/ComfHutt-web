"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { useState } from "react";
import { AskAbout } from "@/components/ask/AskAbout";
import { useWords } from "@/lib/ask/words";
import type { Words } from "@/lib/ask/words/en";
import type { CheckCode, PayloadCheck } from "../../lib/fg1/types";
import { confidenceLabel, formatDate, safeHttpUrl } from "./format";

const stateLabel = (check: PayloadCheck, t: Words): string => t.card.state[check.state];

function CheckCard({
  check,
  expanded,
  onToggle,
  projectId,
}: {
  projectId: string;
  check: PayloadCheck;
  expanded: boolean;
  onToggle: () => void;
}) {
  const t = useWords();
  const contentId = `check-${check.check_id}-details`;
  return (
    <li>
      <div className="group/ask flex flex-wrap items-start sm:flex-nowrap">
      <button
        type="button"
        className="flex min-h-11 w-full min-w-0 items-start gap-3 px-5 py-4 text-left sm:flex-1 sm:pl-6 sm:pr-4"
        aria-expanded={expanded}
        aria-controls={contentId}
        aria-label={t.card.checkLabel({ code: check.check_id, check: check.name, state: stateLabel(check, t) })}
        onClick={onToggle}
      >
        <span className="t-num flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-crux-bg-secondary text-sm text-crux-text-primary">
          {check.check_id}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-crux-text-primary">{check.name}</span>
            <span className="text-xs text-crux-text-secondary">{stateLabel(check, t)}</span>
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
      <AskAbout label={t.common.labelled({ label: check.name, text: check.headline })} about={{ type: "check", check_id: check.check_id }} projectId={projectId} className="mr-3 mt-2.5 hover:bg-crux-green-tint max-sm:-mt-3 max-sm:mb-1 max-sm:ml-[52px]" />
      </div>
      {expanded && (
        <div id={contentId} className="bg-crux-bg-secondary px-5 py-5 sm:px-6">
          <h3 className="text-sm font-semibold text-crux-text-primary">{t.card.why}</h3>
          <p className="mt-2 max-w-[68ch] text-sm leading-6 text-crux-text-secondary">
            {check.reason ?? check.headline}
          </p>
          <div className="mt-4 border-t border-crux-border pt-4">
            <p className="text-sm font-medium text-crux-text-primary">{confidenceLabel(check.confidence, t)}</p>
            <p className="mt-1 max-w-[65ch] text-xs leading-5 text-crux-text-secondary">{t.card.confidence.about}</p>
          </div>
          <div className="mt-4">
            <h4 className="text-sm font-semibold text-crux-text-primary">{t.common.sources}</h4>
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
                          <span className="sr-only"> {t.common.opensNewTab}</span>
                        </a>
                      ) : (
                        <p className="mt-1 text-crux-text-primary">{source.name}</p>
                      )}
                      {source.as_of && (
                        <p className="text-xs text-crux-text-secondary">{t.card.dataAsOf({ date: formatDate(source.as_of, t) })}</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-crux-text-secondary">{t.card.noSources}</p>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/** Checks as rows that open to their reason, confidence and sources. The same rows with or without a letter. */
export function CheckList({ checks, projectId, onCheckExpanded }: { checks: PayloadCheck[]; projectId: string; onCheckExpanded?: (checkId: CheckCode) => void }) {
  const [expanded, setExpanded] = useState<ReadonlySet<CheckCode>>(new Set());
  const toggle = (checkId: CheckCode) => {
    const next = new Set(expanded);
    if (!next.delete(checkId)) {
      next.add(checkId);
      onCheckExpanded?.(checkId);
    }
    setExpanded(next);
  };
  return (
    <ol className="surface-card divide-y divide-crux-border overflow-hidden">
      {checks.map((check) => <CheckCard key={check.check_id} projectId={projectId} check={check} expanded={expanded.has(check.check_id)} onToggle={() => toggle(check.check_id)} />)}
    </ol>
  );
}
