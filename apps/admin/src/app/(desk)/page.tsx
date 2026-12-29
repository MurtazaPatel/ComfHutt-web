"use client";

import { useState } from "react";
import { Alerts, type Alert } from "@/components/Alerts";
import { DayLine } from "@/components/charts";
import { DAYS, Page, Seg, Show, Stat, Stats } from "@/components/ui";
import { useApi } from "@/lib/api";
import { ago, atTime, change, count, onDay, percent, usd } from "@/lib/words";

interface Day { day: string; visitors: number; grade_viewers: number; questions: number; failed: number; sign_ups: number; saves: number; usd?: number }
interface Pair { now: number; before: number | null }
type Compared = "visitors" | "questions" | "sign_ups" | "saves";
type Measure = Compared | "usd";
/** `compare` holds whole days only. An older server does not send it, `since` or `at`. */
interface Overview { days: Day[]; before: Day[]; compare?: { days: number } & Record<Compared, Pair>; since?: { visits: string | null; questions: string | null }; at?: string; now: { visitors_hour: number; questions_hour: number; team_hour?: number; last_action_at?: string | null; last_question_at?: string | null; chat_on: boolean }; money: { today: number; limit: number } | null; alerts: Alert[] }

const NAMES: Record<Measure, string> = { visitors: "Visits", questions: "Questions", sign_ups: "New accounts", saves: "Projects saved", usd: "AI money" };

/** Today is not over, so it is never set against a whole day. `long` says so. */
function Growth({ compare, of, long = false }: { compare: Overview["compare"]; of: Measure; long?: boolean }) {
  if (!compare || of === "usd") return null;
  const { now, before } = compare[of], n = compare.days, one = n === 1;
  const lead = long && `${one ? "Yesterday" : `Last ${n} full days`}: `, was = one ? "the day before" : `the ${n} days before`;
  if (before === null) return <>{lead}{long ? "too" : "Too"} new to compare.</>;
  if (before === 0) return <>{lead}{long ? "none" : "None"} in {was}.</>;
  const c = change(now, before);
  return <>{lead}{c === 0 ? `${long ? "the" : "The"} same as ${was}` : <><b className={`whitespace-nowrap font-semibold ${c > 0 ? "text-green-dark" : "text-danger"}`}>{c > 0 ? "▲" : "▼"} {Math.abs(c)}%</b> on {was}</>}</>;
}
const sum = (rows: Day[], key: keyof Day) => rows.reduce((s, r) => s + Number(r[key] ?? 0), 0);

function Numbers({ o, days }: { o: Overview; days: number }) {
  const [picked, setPicked] = useState<Measure>("visitors");
  const all: Measure[] = ["visitors", "questions", "sign_ups", "saves", ...(o.money ? ["usd" as const] : [])], big = all.includes(picked) ? picked : "visitors";
  const show = (m: Measure) => (m === "usd" ? usd : count) as (v: number) => string, start = (m: Measure) => (m === "visitors" ? o.since?.visits : m === "questions" ? o.since?.questions : null) ?? null;
  const rows = (m: Measure) => { const from = start(m); return o.days.filter((d) => !from || d.day >= from).map((d) => ({ day: d.day, value: Number(d[m] ?? 0) })); };
  const total = (m: Measure) => show(m)(sum(o.days, m)), from = start(big), asked = sum(o.days, "questions"), failed = sum(o.days, "failed"), many = days > 1;
  return (<>
    <section className="card px-5 pb-4 pt-5 md:px-6">
      <div className="mb-5 flex flex-col-reverse gap-x-6 gap-y-3 lg:flex-row lg:items-start lg:justify-between">
        <div><h2 className="text-[14px] font-medium text-text-2">{NAMES[big]}</h2><p className="text-[46px] font-bold leading-[1.1] tracking-[-0.045em]">{total(big)}</p>
          <p className="mt-1 text-[13px] text-text-2">{many ? "Today so far is in it. " : "Today so far. "}<Growth compare={o.compare} of={big} long /></p></div>
        <div className="-mx-1 flex max-w-full gap-1 overflow-x-auto" role="group" aria-label="What the chart shows">{all.map((m) => <button key={m} type="button" aria-pressed={m === big} onClick={() => setPicked(m)}
          className={`min-h-11 cursor-pointer whitespace-nowrap border-b-2 px-2 text-[13px] ${m === big ? "border-green-mid font-semibold" : "border-transparent font-medium text-text-2 hover:text-text"}`}>{NAMES[m]}</button>)}</div>
      </div>
      {many && <DayLine title={NAMES[big]} rows={rows(big)} show={show(big)} />}
      {many && from && rows(big)[0]?.day === from && <p className="mt-1 text-[12px] text-text-3">Counted since {onDay(from)}.</p>}
    </section>
    <Stats>{all.filter((m) => m !== big).map((m) => m === "usd" && o.money
      ? <Stat key={m} label="AI money today" value={usd(o.money.today)} note={`of ${usd(o.money.limit)} allowed`}><div aria-hidden className="h-2 overflow-hidden rounded-full bg-soft"><div className={`h-full rounded-full ${o.money.today >= o.money.limit * 0.9 ? "bg-danger" : "bg-green-mid"}`} style={{ width: `${o.money.limit > 0 ? Math.min(100, (o.money.today / o.money.limit) * 100) : 0}%` }} /></div></Stat>
      : <Stat key={m} label={NAMES[m]} value={total(m)} note={<Growth compare={o.compare} of={m} />}>{many && <DayLine small title={NAMES[m]} rows={rows(m)} show={show(m)} />}</Stat>)}</Stats>
    <dl className="card grid grid-cols-1 divide-y divide-line text-[14px] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">{([
      ["In the last hour", `${count(o.now.visitors_hour)} visits, ${count(o.now.questions_hour)} questions`], ["Last move on the site", o.now.last_action_at ? ago(o.now.last_action_at, o.at) : "None yet"], ["Failed questions", asked ? `${count(failed)}, ${percent(failed, asked)} of all` : "No questions yet"], ["Chat", o.now.chat_on ? "On" : "Off"],
    ] as const).map(([name, value]) => <div key={name} className="flex flex-wrap items-baseline justify-between gap-x-3 px-5 py-3.5"><dt className="text-text-2">{name}</dt><dd className={`font-semibold ${name === "Chat" && !o.now.chat_on ? "text-danger" : ""}`}>{value}</dd></div>)}</dl>
    <p className="max-w-[92ch] text-[12.5px] text-text-3">A visit is one browser tab on one day, so one person can make several. It counts once, on the day it began. Every public page is counted; sign-in and private pages are not. Accounts and saves of our own team are left out, and so are visits and questions from a browser that was opened once with <a className="underline underline-offset-2" href="https://crux.comfhutt.com/?team=1" target="_blank" rel="noreferrer">this team link</a>. Open it on each of your devices; ours from before are still in.</p>
  </>);
}

export default function OverviewPage() {
  const [days, setDays] = useState<number>(7), overview = useApi<Overview>(`/overview?days=${days}`, 60_000), at = overview.data?.at;
  return (
    <Page title="Overview" lead={at ? `Updated ${atTime(at)}. Days start at midnight in India.` : "Days start at midnight in India."} tools={<Seg label="Period" value={days} options={DAYS} onChange={setDays} />}>
      <Show of={overview}>{(o) => <><Alerts alerts={o.alerts} /><Numbers o={o} days={days} /></>}</Show>
    </Page>
  );
}
