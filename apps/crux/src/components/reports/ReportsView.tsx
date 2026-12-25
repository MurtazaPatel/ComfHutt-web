"use client";

import { ArrowLeft, Search } from "lucide-react";
import { formatDate } from "@/components/fg1/format";
import { Frame, Retry } from "@/components/ask/KeptViews";
import type { Reading } from "@/components/settings/useRead";
import { findOlder, MOST_OLDER, publishedName, type OlderResult } from "@/lib/ask/account";
import { useWords } from "@/lib/ask/words";
import type { Words } from "@/lib/ask/words/en";
import type { PublicIndexRow } from "@/lib/fg1/types";

const LEAD = "mt-2 max-w-[62ch] text-[14px] leading-6 text-crux-text-secondary";

/** What was given then: the letter, or for the oldest results the number, or that there was neither. */
const given = ({ letter, score }: OlderResult, t: Words) => (letter ? t.mine.olderGrade({ letter }) : score !== null ? t.mine.olderScore({ score }) : t.mine.olderNoGrade);

function OlderMethod() {
  const t = useWords();
  return <span className="inline-block whitespace-nowrap rounded-full border border-crux-border px-2 text-[12px] font-normal leading-5 text-crux-text-secondary">{t.mine.olderMethod}</span>;
}

/** As tall as three results, so what follows does not move when they arrive. */
function Waiting() {
  const t = useWords();
  return (
    <>
      <p role="status" className="sr-only">{t.mine.olderLoading}</p>
      <ul aria-hidden className="mt-5 divide-y divide-crux-line border-y border-crux-line">
        {[0, 1, 2].map((row) => (
          <li key={row} className="flex min-h-[82px] flex-col justify-center gap-2.5 py-3">
            <span className="ask-wait block h-4 w-56 max-w-full rounded-full bg-crux-bg-secondary" />
            <span className="ask-wait block h-3 w-36 rounded-full bg-crux-bg-secondary" />
          </li>
        ))}
      </ul>
    </>
  );
}

function Results({ list, rows, onReport, onSearch }: { list: OlderResult[]; rows: PublicIndexRow[]; onReport: (id: string) => void; onSearch: (query: string) => void }) {
  const t = useWords();
  return (
    <>
      <ul className="mt-5 divide-y divide-crux-line border-y border-crux-line">
        {list.map((result) => {
          const published = publishedName(result, rows);
          return (
            <li key={result.id} className="flex flex-wrap items-center justify-between gap-x-2 py-3">
              <button type="button" data-result={result.id} onClick={() => onReport(result.id)} className="-mx-3 min-h-14 min-w-0 grow basis-64 rounded-[var(--radius-control)] px-3 py-1.5 text-left transition-colors duration-150 hover:bg-crux-green-tint motion-reduce:transition-none">
                <span className="block break-words text-[16px] font-medium leading-6 text-crux-text-primary">{result.name ?? t.mine.unnamed}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-5 text-crux-text-secondary">
                  <span>{given(result, t)}</span><OlderMethod /><span>{formatDate(result.date, t)}</span>
                </span>
              </button>
              {published && (
                <button type="button" onClick={() => onSearch(published)} aria-label={t.common.askCruxAbout({ subject: published })} className="-ml-3 inline-flex min-h-11 items-center rounded-full px-3 text-[13px] font-medium text-crux-green-dark hover:bg-crux-green-tint focus-visible:rounded-full sm:ml-0">{t.common.askCrux}</button>
              )}
            </li>
          );
        })}
      </ul>
      {list.length >= MOST_OLDER && <p className="mt-3 text-[13px] leading-5 text-crux-text-secondary">{t.mine.olderLatest({ count: list.length })}</p>}
    </>
  );
}

function OneResult({ result, rows, onSearch }: { result: OlderResult; rows: PublicIndexRow[]; onSearch: (query: string) => void }) {
  const t = useWords();
  const published = publishedName(result, rows);
  return (
    <article>
      <h2 tabIndex={-1} data-result-title className="t-h3 mt-3 break-words text-crux-text-primary outline-none">{result.name ?? t.mine.unnamed}</h2>
      {result.place && <p className="mt-1 break-words text-[14px] leading-6 text-crux-text-secondary">{result.place}</p>}
      <div className="mt-5 border-y border-crux-line py-5">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[20px] font-semibold leading-7 text-crux-text-primary">{given(result, t)}<OlderMethod /></p>
        {result.letter && result.score !== null && <p className="mt-1 text-[15px] leading-6 text-crux-text-primary">{t.mine.olderScore({ score: result.score })}</p>}
        <p className="mt-1 text-[14px] leading-6 text-crux-text-secondary">{t.mine.olderOn({ date: formatDate(result.date, t) })}</p>
      </div>
      <p className="mt-4 max-w-[62ch] text-[14px] leading-6 text-crux-text-secondary">{t.mine.olderNote}</p>
      {published && <button type="button" onClick={() => onSearch(published)} className="btn-crux mt-5"><Search aria-hidden size={16} />{t.mine.olderSearch}</button>}
    </article>
  );
}

export function ReportsView({ older, onRetry, reportId, rows, onReport, onSearch, onSaved, onCheck }: {
  older: Reading<OlderResult[]>;
  onRetry: () => void;
  reportId: string | null;
  /** The public list, to know which of these projects CRUX grades today. */
  rows: PublicIndexRow[];
  onReport: (id: string | null) => void;
  onSearch: (query: string) => void;
  onSaved: () => void;
  onCheck: () => void;
}) {
  const t = useWords();
  const failed = older.status === "failed" && <div role="alert" className="mt-5 text-[15px] leading-6 text-crux-text-primary"><p>{t.mine.olderFailed}</p><Retry onClick={onRetry} /></div>;
  if (reportId) {
    const result = older.status === "ready" ? findOlder(older.value, reportId) : null;
    return (
      <Frame view="reports">
        <button type="button" onClick={() => onReport(null)} className="-ml-3 mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[14px] font-medium text-crux-green-dark hover:bg-crux-green-tint focus-visible:rounded-full"><ArrowLeft aria-hidden size={16} />{t.mine.backToReports}</button>
        {older.status === "loading" ? <Waiting /> : failed || (result
          ? <OneResult result={result} rows={rows} onSearch={onSearch} />
          : <p tabIndex={-1} data-result-title className="mt-4 max-w-[52ch] text-[16px] leading-7 text-crux-text-primary outline-none">{t.mine.olderMissing}</p>)}
      </Frame>
    );
  }
  const none = older.status === "ready" && older.value.length === 0;
  return (
    <Frame view="reports">
      <p className={LEAD}>{t.mine.reportsLead}</p>
      <button type="button" onClick={onSaved} className="btn-crux btn-crux--outline mt-4">{t.mine.seeSaved}</button>
      <section aria-labelledby="older-results" className="mt-9">
        <h2 id="older-results" className="t-h3 text-crux-text-primary">{t.mine.older}</h2>
        {none ? (
          <>
            <p className="mt-3 max-w-[52ch] text-[16px] leading-7 text-crux-text-primary">{t.mine.olderNone} {t.mine.olderInvite}</p>
            <button type="button" onClick={onCheck} className="btn-crux mt-5">{t.kept.checkProject}</button>
          </>
        ) : (
          <>
            <p className={LEAD}>{t.mine.olderLead}</p>
            {older.status === "loading" ? <Waiting /> : failed || (older.status === "ready" && <Results list={older.value} rows={rows} onReport={onReport} onSearch={onSearch} />)}
          </>
        )}
      </section>
    </Frame>
  );
}
