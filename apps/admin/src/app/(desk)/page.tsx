"use client";

import { useState } from "react";
import { Choice, DayBars, DAYS, Page, Say, Section, Show, Stat, Stats } from "@/components/ui";
import { useApi } from "@/lib/api";
import { count, percent, usd } from "@/lib/words";

interface Day { day: string; visitors: number; grade_viewers: number; questions: number; failed: number; sign_ups: number; saves: number; usd?: number }
export interface Alert { id: string; level: "act" | "watch"; text: string }
interface Overview { days: Day[]; before: Day[]; now: { visitors_hour: number; questions_hour: number; failed_hour: number; chat_on: boolean }; money: { today: number; limit: number } | null; alerts: Alert[] }

const sum = (rows: Day[], key: keyof Day) => rows.reduce((s, r) => s + Number(r[key] ?? 0), 0);
export const Alerts = ({ alerts }: { alerts: Alert[] }) => (alerts.length === 0 ? <Say>Nothing needs you right now.</Say>
  : <ul className="space-y-2" aria-label="What needs attention">{alerts.map((a) => <li key={a.id}><Say tone={a.level === "act" ? "problem" : "watch"}><strong>{a.level === "act" ? "Act now." : "Watch."}</strong> {a.text}</Say></li>)}</ul>);

export default function OverviewPage() {
  const [days, setDays] = useState<number>(7), overview = useApi<Overview>(`/overview?days=${days}`, 60_000);
  return (
    <Page title="Overview" lead="Visitors, chats and sign-ups. Days start at midnight in India." tools={<Choice label="Period" value={days} options={DAYS} onChange={setDays} />}>
      <Show of={overview}>{(o) => {
        const stat = (label: string, key: keyof Day) => { const now = sum(o.days, key), was = sum(o.before, key); return <Stat label={label} value={count(now)} note={was ? `${count(was)} in the ${days === 1 ? "day" : `${days} days`} before` : "Nothing before to compare with"} />; };
        const asked = sum(o.days, "questions"), failed = sum(o.days, "failed");
        const bars = (title: string, key: keyof Day, show = count as (v: number) => string) => <DayBars title={title} rows={o.days.map((d) => ({ day: d.day, value: Number(d[key] ?? 0) }))} show={show} />;
        return (<>
          <Alerts alerts={o.alerts} />
          <Stats>
            {stat("Visitors, counted by day", "visitors")}{stat("Questions to the chat", "questions")}{stat("New accounts", "sign_ups")}{stat("Projects saved", "saves")}
            <Stat label="Questions that failed" value={count(failed)} note={asked ? `${percent(failed, asked)} of all questions` : "No questions yet"} />
            <Stat label="In the last hour" value={count(o.now.visitors_hour)} note={`visitors, with ${count(o.now.questions_hour)} questions`} />
            {o.money && <Stat label="AI money today" value={usd(o.money.today)} note={`of ${usd(o.money.limit)} allowed`} />}
            <Stat label="Chat" value={o.now.chat_on ? "On" : "Off"} />
          </Stats>
          {days > 1 && <Section title="Day by day"><div className="grid gap-8 md:grid-cols-2">{bars("Visitors", "visitors")}{bars("Questions", "questions")}{bars("New accounts", "sign_ups")}{o.money && bars("AI money", "usd", usd)}</div></Section>}
        </>);
      }}</Show>
    </Page>
  );
}
