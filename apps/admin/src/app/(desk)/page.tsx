"use client";

import { useState } from "react";
import { Alerts, type Alert } from "@/components/Alerts";
import { Choice, DayBars, DAYS, Page, Say, Section, Show, Stat, Stats } from "@/components/ui";
import { useApi } from "@/lib/api";
import { against, atTime, count, percent, usd } from "@/lib/words";

interface Day { day: string; visitors: number; grade_viewers: number; questions: number; failed: number; sign_ups: number; saves: number; usd?: number }
interface Pair { now: number; before: number | null }
type Compared = "visitors" | "questions" | "sign_ups" | "saves";
/** `compare` holds whole days only. An older server does not send it, `since` or `at`. */
interface Overview { days: Day[]; before: Day[]; compare?: { days: number } & Record<Compared, Pair>; since?: { visits: string | null; questions: string | null }; at?: string; now: { visitors_hour: number; questions_hour: number; failed_hour: number; chat_on: boolean }; money: { today: number; limit: number } | null; alerts: Alert[] }

/** Today is not over, so it is never set against a whole day. */
function growth(compare: Overview["compare"], key: Compared): string {
  if (!compare) return "";
  const { now, before } = compare[key], n = compare.days, last = n === 1 ? "Yesterday" : `Last ${n} full days`;
  if (before === null) return `${last}: ${count(now)}. Not counted long enough to compare.`;
  if (before === 0) return `${last}: ${count(now)}. None in the ${n === 1 ? "day" : `${n} days`} before.`;
  return `${last}: ${count(now)}. ${against(now, before)} the ${n === 1 ? "day" : `${n} days`} before.`;
}
const sum = (rows: Day[], key: keyof Day) => rows.reduce((s, r) => s + Number(r[key] ?? 0), 0);

export default function OverviewPage() {
  const [days, setDays] = useState<number>(7), overview = useApi<Overview>(`/overview?days=${days}`, 60_000);
  return (
    <Page title="Overview" lead="Visits, chats and new accounts. Days start at midnight in India, and today is not over yet." tools={<Choice label="Period" value={days} options={DAYS} onChange={setDays} />}>
      <Show of={overview}>{(o) => {
        const stat = (label: string, key: Compared) => <Stat label={label} value={count(sum(o.days, key))} note={growth(o.compare, key)} />;
        const asked = sum(o.days, "questions"), failed = sum(o.days, "failed");
        const bars = (title: string, key: keyof Day, show = count as (v: number) => string, since?: string | null) => <DayBars title={title} since={since} rows={o.days.filter((d) => !since || d.day >= since).map((d) => ({ day: d.day, value: Number(d[key] ?? 0) }))} show={show} />;
        return (<>
          <Alerts alerts={o.alerts} />
          <Stats>
            {stat("Visits", "visitors")}{stat("Questions to the chat", "questions")}{stat("New accounts", "sign_ups")}{stat("Projects saved and kept", "saves")}
            <Stat label="Questions that failed" value={count(failed)} note={asked ? `${percent(failed, asked)} of all questions` : "No questions yet"} />
            <Stat label="In the last hour" value={count(o.now.visitors_hour)} note={`visits, with ${count(o.now.questions_hour)} questions`} />
            {o.money && <Stat label="AI money today" value={usd(o.money.today)} note={`of ${usd(o.money.limit)} allowed`} />}
            <Stat label="Chat" value={o.now.chat_on ? "On" : "Off"} />
          </Stats>
          <Say>A visit is one browser tab on one day. The same person can make several. The home page, the chat and project pages are counted; the guides, the project list and fact sheets are not. Visits and questions of our own team are in these numbers; accounts of our own team are not.{o.at && ` Read at ${atTime(o.at)}.`}</Say>
          {days > 1 && <Section title="Day by day"><div className="grid gap-8 md:grid-cols-2">{bars("Visits", "visitors", count, o.since?.visits)}{bars("Questions", "questions", count, o.since?.questions)}{bars("New accounts", "sign_ups")}{o.money && bars("AI money", "usd", usd)}</div></Section>}
        </>);
      }}</Show>
    </Page>
  );
}
