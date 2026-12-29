"use client";

import { useEffect, useState } from "react";
import { Bars } from "@/components/charts";
import { Page, Ranked, Seg, Show } from "@/components/ui";
import { useApi } from "@/lib/api";
import { bars } from "@/lib/weeks";
import { count, longDay, percent, topicName } from "@/lib/words";

interface Summary {
  from: string; to: string; at: string; since: { visits: string | null; questions: string | null };
  totals: { visitors: number; grade_viewers: number; questions: number; sign_ups: number; saves: number }; projects_graded: number | null; answered: { of: number; n: number };
  days: { day: string; visitors: number; questions: number }[]; topics: { topic: string; questions: number }[];
}
const PERIODS = [[30, "30 days"], [90, "90 days"], [0, "Since the start"]] as const;

/** The year once, when both days are in it. */
const period = (from: string, to: string) => `${from.slice(0, 4) === to.slice(0, 4) ? longDay(from).replace(/ \d{4}$/, "") : longDay(from)} to ${longDay(to)}`;

/** Made for one screenshot. No money, no person, and every number says what it is. */
function Sheet({ s }: { s: Summary }) {
  const asked = s.since.questions, chart = bars(s.days.filter((d) => !asked || d.day >= asked).map((d) => ({ day: d.day, value: d.questions })), s.to);
  const big: [string, string][] = [["Questions answered", count(s.answered.n)], ["Visits", count(s.totals.visitors)], ["New accounts", count(s.totals.sign_ups)], ...(s.projects_graded === null ? [] : [["Projects graded", count(s.projects_graded)] as [string, string]])];
  return (
    <article className="flex min-h-[700px] w-full max-w-[1180px] flex-col px-5 py-7 md:px-12 md:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[24px] font-extrabold tracking-[-0.03em]">CRUX</p><p className="text-[14px] text-text-2">{period(s.from, s.to)}</p></div>
      <h2 className="mb-8 mt-7 text-balance text-[30px] font-bold leading-[1.12] tracking-[-0.04em] md:text-[42px]">Home buyers ask. CRUX answers <br className="hidden md:block" />from the public record.</h2>
      <dl className="grid grid-cols-2 border-y border-line lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">{big.map(([name, value]) => <div key={name} className="flex flex-col-reverse justify-end py-5"><dt className="mt-2 text-[15px] text-text-2">{name}</dt><dd className="text-[36px] font-bold leading-none tracking-[-0.05em] md:text-[48px]">{value}</dd></div>)}</dl>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
        <Bars title={chart.each === "week" ? "Questions each week" : "Questions each day"} rows={chart.rows} show={count} each={chart.each} />
        <section><h3 className="mb-4 text-[16px] font-semibold tracking-[-0.01em]">What buyers ask about</h3><Ranked rows={s.topics.map((t) => ({ name: topicName(t.topic), value: t.questions }))} empty="No topics yet." show={count} /></section>
      </div>
      <footer className="mt-auto flex flex-wrap justify-between gap-x-8 gap-y-1 pt-8 text-[12.5px] text-text-3">
        <p>{s.answered.of > 0 && `${percent(s.answered.n, s.answered.of)} of finished questions got an answer. `}A visit is one browser tab, not one person.{s.since.visits && s.since.visits > s.from && ` Visits are counted since ${longDay(s.since.visits)}.`}{asked && asked > s.from && ` Questions are counted since ${longDay(asked)}.`}</p><p>crux.comfhutt.com</p></footer>
    </article>
  );
}

export default function SummaryPage() {
  const [days, setDays] = useState<number>(0), [clean, setClean] = useState(false), summary = useApi<Summary>(`/summary?days=${days}`);
  useEffect(() => {
    if (!clean) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setClean(false); };
    document.addEventListener("keydown", key);
    document.documentElement.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.documentElement.style.overflow = ""; };
  }, [clean]);
  return (
    <Page title="Investor summary" lead="One clean page for a screenshot. No money and no personal details on it."
      tools={<div className="flex max-w-full flex-wrap items-center gap-3"><Seg label="Period" value={days} options={PERIODS} onChange={setDays} /><button type="button" className="btn btn-main" disabled={!summary.data} onClick={() => setClean(true)}>Full screen</button></div>}>
      <Show of={summary}>{(s) => clean ? (
        <div role="dialog" aria-modal="true" aria-label="Investor summary, full screen" className="fixed inset-0 z-50 m-0! overflow-y-auto bg-page" onClick={() => setClean(false)}>
          <button type="button" autoFocus className="sr-only">Back to the staff site</button>
          <div className="mx-auto flex min-h-full w-full max-w-[1180px] items-center"><Sheet s={s} /></div>
        </div>
      ) : <div className="card overflow-hidden"><Sheet s={s} /></div>}</Show>
      <p className="text-[13px] text-text-2">Full screen hides the menu. Press Esc or click anywhere to come back.</p>
    </Page>
  );
}
