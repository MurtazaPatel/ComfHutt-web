"use client";

import { useState } from "react";
import { DAYS, Page, Ranked, Say, Section, Seg, Show, Stat, Stats } from "@/components/ui";
import { useApi } from "@/lib/api";
import { capital, CHAT_LANG, count } from "@/lib/words";

interface Count { name: string; people: number }
interface Watched { connected: true; devices: Count[]; languages: Count[]; sources: Count[]; pages: Count[]; returned: { after: number; share: number | null }[]; links: { recordings: string; heatmaps: string; funnels: string } }
interface Behaviour {
  own: {
    steps: { visited: number; saw_grade: number; questions: number; sign_ups: number; saves: number };
    actions: { name: string; n: number; visitors: number }[];
    sources: { source: string; visitors: number }[];
    projects: { project_id: string; name: string | null; visitors: number }[];
  };
  watched: Watched | { connected: false; why: "off" | "no_answer" };
}

const ACTIONS: Record<string, string> = {
  page_view: "Opened a page", search: "Searched", search_no_result: "Searched and found nothing", chip_used: "Used a suggestion button", surprise_me: "Asked for a random project",
  animation_completed: "Watched the grading animation to the end", animation_skipped: "Skipped the grading animation", grade_viewed: "Saw a grade", check_expanded: "Opened one check",
  share: "Shared", notify_signup: "Asked to be told later", city_vote: "Voted for a city", offline_mode: "Lost the connection", feedback_opened: "Opened the feedback box", feedback_sent: "Sent feedback",
};
const LINKS = [["recordings", "Recordings"], ["heatmaps", "Heatmaps"], ["funnels", "Funnels"]] as const;
const people = (rows: Count[], name: (v: string) => string = (v) => v) => rows.map((r) => ({ name: name(r.name), value: r.people }));

function Outside({ watched }: { watched: Behaviour["watched"] }) {
  if (!watched.connected) return (
    <Section title="Clicks, recordings and returning visitors">
      <Say>{watched.why === "off" ? "This page is not connected to PostHog. That says nothing about the website itself: whether PostHog runs there is set apart from this page, and the public privacy page says what it does." : "PostHog did not answer. Try again in a few minutes."}</Say>
    </Section>
  );
  const list = (title: string, rows: { name: string; value: number }[]) => <div className="min-w-0"><h3 className="mb-3 text-[14px] font-semibold">{title}</h3><Ranked rows={rows} empty="Nothing yet." show={count} /></div>;
  return (<>
    <Section title="Clicks, recordings and returning visitors" note="These numbers count people, from PostHog.">
      <div className="grid gap-8 md:grid-cols-2">
        {list("Devices", people(watched.devices))}{list("Browser languages", people(watched.languages, (v) => CHAT_LANG[v] ?? v))}{list("Came from", people(watched.sources))}{list("Pages", people(watched.pages))}
      </div>
      <ul className="mt-6 flex flex-wrap gap-x-6">{LINKS.map(([key, name]) => <li key={key}><a href={watched.links[key]} target="_blank" rel="noreferrer" className="flex min-h-11 items-center font-semibold underline underline-offset-4">{name}</a></li>)}</ul>
    </Section>
    <Stats>{watched.returned.map((r) => <Stat key={r.after} label={`Came back after ${r.after === 1 ? "1 day" : `${r.after} days`}`} value={r.share === null ? "Not known yet" : `${Math.round(r.share * 100)}%`} />)}</Stats>
  </>);
}

export default function BehaviourPage() {
  const [days, setDays] = useState<number>(7), behaviour = useApi<Behaviour>(`/behaviour?days=${days}`);
  return (
    <Page title="Behaviour" lead="What people do on the site. A visit is one browser tab, not one person." tools={<Seg label="Period" value={days} options={DAYS} onChange={setDays} />}>
      <Show of={behaviour}>{({ own, watched }) => (<>
        <Section title="From a visit to a saved project" note="Counts of the same days, not the same people: we do not follow anyone from step to step.">
          <Ranked empty="Nothing yet." show={count} rows={[
            { name: "Visited", value: own.steps.visited }, { name: "Saw a grade", value: own.steps.saw_grade }, { name: "Questions asked", value: own.steps.questions },
            { name: "Made an account", value: own.steps.sign_ups }, { name: "Saved a project", value: own.steps.saves },
          ]} />
        </Section>
        <Section title="What people do" note="How many times, and in how many visits.">
          <Ranked empty="Nothing yet." show={count} rows={own.actions.map((a) => ({ name: ACTIONS[a.name] ?? capital(a.name), value: a.n, note: `${count(a.visitors)} visits` }))} />
        </Section>
        <div className="grid gap-4 md:grid-cols-2">
          <Section title="Where they come from" note="Visits by the source named in the link."><Ranked empty="Nothing yet." show={count} rows={own.sources.map((s) => ({ name: s.source, value: s.visitors }))} /></Section>
          <Section title="Projects they open" note="Visits for each project."><Ranked empty="Nothing yet." show={count} rows={own.projects.map((p) => ({ name: p.name ? `${p.name} (${p.project_id})` : `Project ${p.project_id}`, value: p.visitors }))} /></Section>
        </div>
        <Outside watched={watched} />
      </>)}</Show>
    </Page>
  );
}
