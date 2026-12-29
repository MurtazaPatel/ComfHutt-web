"use client";

import { useState } from "react";
import Link from "next/link";
import { DAYS, Page, Ranked, Say, Section, Seg, Show, Stat, Stats } from "@/components/ui";
import { useApi } from "@/lib/api";
import { actionName, lasted, SIGNALS, type Signal } from "@/lib/visits";
import { CHAT_LANG, count, percent } from "@/lib/words";

interface Count { name: string; people: number }
interface Watched { connected: true; devices: Count[]; languages: Count[]; returned: { after: number; share: number | null }[]; links: { recordings: string; heatmaps: string; funnels: string } }
interface Behaviour {
  own: {
    visits: number; one_action: number; seconds_p50: number | null; steps: { visited: number; saw_grade: number; deeper: number; serious: number }; signals: Record<Signal, number>;
    after_grade: { n: number; p50: number | null; p75: number | null }; last: { name: string; visits: number }[]; actions: { name: string; n: number; visits: number }[]; sources: { source: string; visits: number }[];
    pages: { page: string; visits: number }[]; projects: { project_id: string; name: string | null; visits: number; saw_grade: number; saved: number }[]; feedback: { useful: number; confusing: number; wrong: number };
  };
  watched: Watched | { connected: false; why: "off" | "no_answer" };
}
/** The steps are drawn apart, so the two that repeat them are not in this list. */
const SIGNS = (Object.keys(SIGNALS) as Signal[]).filter((s) => s !== "deeper" && s !== "serious");
const PAGES: Record<string, string> = { "home and chat": "Home and chat", "project page": "A project page", guides: "List of guides", projects: "List of projects", facts: "Fact sheets", methodology: "How grading works" };
const pageName = (v: string) => PAGES[v] ?? (v.startsWith("guide ") ? `Guide: ${v.slice(6).replaceAll("-", " ")}` : v.charAt(0).toUpperCase() + v.slice(1));
const LINKS = [["recordings", "Recordings"], ["heatmaps", "Heatmaps"], ["funnels", "Funnels"]] as const;
const people = (rows: Count[], name: (v: string) => string = (v) => v) => rows.map((r) => ({ name: name(r.name), value: r.people }));

/** Each step holds only visits of the step before it, so the shares can be read from one to the next. */
function Steps({ steps, days }: { steps: Behaviour["own"]["steps"]; days: number }) {
  const rows: [string, number, Signal?][] = [["Visited", steps.visited], ["Saw a grade", steps.saw_grade], ["Looked deeper", steps.deeper, "deeper"], ["Saved a project or used a checklist", steps.serious, "serious"]];
  return (
    <ol className="space-y-4">{rows.map(([name, value, signal], i) => <li key={name}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-[14px]"><span>{signal ? <Link className="font-medium underline decoration-edge underline-offset-4 hover:decoration-text" href={`/visits?signal=${signal}&days=${days}`}>{name}</Link> : <span className="font-medium">{name}</span>}</span>
        <span className="num"><b className="font-semibold">{count(value)}</b>{i > 0 && <span className="ml-2 text-text-2">{rows[i - 1][1] > 0 ? `${percent(value, rows[i - 1][1])} of the step before` : ""}</span>}</span></div>
      <div aria-hidden className="mt-1.5 h-3 rounded-full bg-soft"><div className="h-full rounded-full bg-green-mid" style={{ width: `${steps.visited > 0 ? (value / steps.visited) * 100 : 0}%` }} /></div></li>)}</ol>
  );
}

function Outside({ watched }: { watched: Behaviour["watched"] }) {
  if (!watched.connected) return (
    <Section title="Clicks, recordings and returning visitors">
      <Say>{watched.why === "off" ? "This page is not connected to PostHog. That says nothing about the website itself: whether PostHog runs there is set apart from this page, and the public privacy page says what it does." : "PostHog did not answer. Try again in a few minutes."}</Say>
    </Section>
  );
  const list = (title: string, rows: { name: string; value: number }[]) => <div className="min-w-0"><h3 className="mb-3 text-[14px] font-semibold">{title}</h3><Ranked rows={rows} empty="Nothing yet." show={count} /></div>;
  return (<>
    <Section title="Devices, recordings and returning visitors" note="From PostHog, a second tool. It counts browsers and misses everyone who blocks it or switched it off, so these numbers are lower than ours and are not set beside them.">
      <div className="grid gap-8 md:grid-cols-2">{list("Devices", people(watched.devices))}{list("Browser languages", people(watched.languages, (v) => CHAT_LANG[v] ?? v))}</div>
      <ul className="mt-6 flex flex-wrap gap-x-6">{LINKS.map(([key, name]) => <li key={key}><a href={watched.links[key]} target="_blank" rel="noreferrer" className="flex min-h-11 items-center font-semibold underline underline-offset-4">{name}</a></li>)}</ul>
    </Section>
    <Stats>{watched.returned.map((r) => <Stat key={r.after} label={`Came back after ${r.after === 1 ? "1 day" : `${r.after} days`}`} value={r.share === null ? "Not known yet" : `${Math.round(r.share * 100)}%`} />)}</Stats>
  </>);
}

export default function BehaviourPage() {
  const [days, setDays] = useState<number>(7), behaviour = useApi<Behaviour>(`/behaviour?days=${days}`);
  return (
    <Page title="Behaviour" lead="What visits hold, added up. A visit is one browser tab, not one person." tools={<Seg label="Period" value={days} options={DAYS} onChange={setDays} />}>
      <Show of={behaviour}>{({ own, watched }) => (<>
        <Section title="How far visits get" note="Each step holds only visits of the step before it."><Steps steps={own.steps} days={days} /></Section>
        <Stats>
          <Stat label="Half of visits last under" value={lasted(own.seconds_p50)} note="Visits with two actions or more" />
          <Stat label="Half do the next thing after a grade within" value={lasted(own.after_grade.p50)} note={own.after_grade.n > 0 ? `3 of 4 within ${lasted(own.after_grade.p75)}` : "No visit went on yet"} />
          <Stat label="One action, then gone" value={own.visits > 0 ? percent(own.one_action, own.visits) : "No visits yet"} note={own.visits > 0 ? `${count(own.one_action)} visits` : undefined} />
          <Stat label="Feedback" value={count(own.feedback.useful + own.feedback.confusing + own.feedback.wrong)} note={`${count(own.feedback.useful)} useful, ${count(own.feedback.confusing)} confusing, ${count(own.feedback.wrong)} wrong`} />
        </Stats>
        <Section title="What buyers may be feeling" note="Signs, not facts. Each is a plain rule about what was pressed, never a guess about who someone is. One visit can show more than one sign. Tap a sign to see its visits.">
          <ul className="grid gap-x-8 md:grid-cols-2">{SIGNS.map((key) => { const s = SIGNALS[key], n = own.signals[key], all = s.of === "grade" ? own.steps.saw_grade : own.visits; return (
            <li key={key} className="flex items-start justify-between gap-4 border-t border-line py-3.5"><div className="min-w-0"><Link href={`/visits?signal=${key}&days=${days}`} className="text-[14px] font-semibold underline decoration-edge underline-offset-4 hover:decoration-text">{s.name}</Link><p className="mt-0.5 text-[13px] text-text-2">{s.what}</p></div>
              <p className="num shrink-0 text-right"><b className="text-[18px] font-semibold tracking-[-0.02em]">{count(n)}</b>{all > 0 && <span className="block text-[12px] text-text-3">{percent(n, all)} of {s.of === "grade" ? "visits with a grade" : "visits"}</span>}</p></li>); })}</ul>
        </Section>
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Section title="What people do" note="How many times, and in how many visits."><Ranked empty="Nothing yet." show={count} rows={own.actions.map((a) => ({ name: actionName(a.name), value: a.n, note: `${count(a.visits)} visits` }))} /></Section>
          <div className="min-w-0 space-y-4">
            <Section title="The last thing they do" note="Where visits end."><Ranked empty="Nothing yet." show={count} rows={own.last.slice(0, 8).map((l) => ({ name: actionName(l.name), value: l.visits }))} /></Section>
            <Section title="Where they come from" note="By the source named in the link. Most links name none."><Ranked empty="Nothing yet." show={count} rows={own.sources.map((s) => ({ name: s.source === "not named" ? "Not named" : s.source, value: s.visits }))} /></Section>
          </div>
        </div>
        <Section title="Projects they open" note="In visits. Saving is counted since the day this page began to count it." flush={own.projects.length > 0}>
          {own.projects.length === 0 ? <p className="text-[14px] text-text-2">Nothing yet.</p> : (
            <table className="table min-w-[520px]"><thead><tr><th scope="col">Project</th><th scope="col" className="r">Visits</th><th scope="col" className="r">Saw the grade</th><th scope="col" className="r">Saved it</th></tr></thead>
              <tbody>{own.projects.map((p) => <tr key={p.project_id}><th scope="row">{p.name ?? "Project"} <span className="font-normal text-text-3">{p.project_id}</span></th><td className="r">{count(p.visits)}</td><td className="r">{count(p.saw_grade)}</td><td className="r">{count(p.saved)}</td></tr>)}</tbody></table>)}
        </Section>
        <Section title="Pages they open" note="In visits."><Ranked empty="Nothing yet." show={count} rows={own.pages.map((p) => ({ name: pageName(p.page), value: p.visits }))} /></Section>
        <Outside watched={watched} />
      </>)}</Show>
    </Page>
  );
}
