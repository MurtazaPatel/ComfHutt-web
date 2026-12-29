"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Choice, DAYS, Nothing, Page, Say, Section, Seg, Show } from "@/components/ui";
import { useApi } from "@/lib/api";
import { actionName, lasted, SIGNALS, signalName, type Signal } from "@/lib/visits";
import { atTime, capital, count } from "@/lib/words";

interface Visit { visit: number; began: string; actions: number; seconds: number; source: string | null; grades: number; asked: number; last_name: string | null; signals: Signal[] }
interface Step { n: number; at_second: number; name: string; tag: string | null; project_id: string | null; project: string | null }
interface List { page_size: number; found: number; visits: Visit[] }
const OPTIONS = [["", "All visits"], ...(Object.keys(SIGNALS) as Signal[]).map((k) => [k, SIGNALS[k].name] as const)] as const;

const CHECKS: Record<string, string> = { L: "Legal", D: "Delivery", B: "Builder", P: "Price", N: "Nearby" };
/** What a step was about, when its mark says something a reader can use. */
function about({ name, tag, project, project_id }: Step): string {
  const on = project ?? (project_id && `project ${project_id}`);
  const what = !tag ? null : name === "check_expanded" ? (CHECKS[tag] ?? tag) : name === "question_asked" || name === "claim_checked" ? `${capital(tag)} answer` : tag.replaceAll("-", " ");
  return [what, on].filter(Boolean).join(", ");
}

function Path({ id }: { id: number }) {
  const path = useApi<{ actions: number; steps: Step[] }>(`/visits/${id}`);
  if (!path.data) return path.error ? <Say tone="problem">{path.error.message}</Say> : <p role="status" className="text-[14px] text-text-2">Loading</p>;
  const { steps, actions } = path.data;
  return (<>
    <ol className="relative space-y-3 border-l border-line pl-5">{steps.map((s, i) => { const gap = i > 0 ? s.at_second - steps[i - 1].at_second : 0; return (
      <li key={s.n} className="relative flex gap-3 text-[14px]"><i aria-hidden className={`absolute -left-[25px] top-[7px] size-2.5 rounded-full border-2 border-white ${gap >= 60 ? "bg-warning" : "bg-green-mid"}`} />
        <span className="num w-[86px] shrink-0 text-text-3">{i === 0 ? "Start" : lasted(s.at_second)}</span><span className="min-w-0"><span className="font-medium">{actionName(s.name)}</span>{about(s) && <span className="text-text-2">, {about(s)}</span>}
        {gap >= 60 && <span className="ml-2 whitespace-nowrap rounded-full bg-warning-tint px-2 py-0.5 text-[12px] text-warning">after a pause of {lasted(gap)}</span>}</span></li>); })}</ol>
    {actions > steps.length && <p className="mt-3 text-[13px] text-text-2">The first {count(steps.length)} of {count(actions)} actions.</p>}
  </>);
}

function Row({ v }: { v: Visit }) {
  const [open, setOpen] = useState(false), id = `visit-${v.visit}`;
  return (
    <li className="border-t border-line first:border-t-0">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="grid w-full cursor-pointer gap-x-5 gap-y-1.5 px-5 py-3.5 text-left text-[14px] hover:bg-page md:grid-cols-[120px_185px_1fr_auto] md:items-center">
        <span className="font-medium">{atTime(v.began)}</span>
        <span className="num text-text-2">{count(v.actions)} {v.actions === 1 ? "action" : "actions"}{v.actions > 1 && `, ${lasted(v.seconds)}`}</span>
        <span className="min-w-0 text-text-2">{v.last_name && <>Ended with: <span className="text-text">{actionName(v.last_name).toLowerCase()}</span></>}{v.source && <span className="ml-2 whitespace-nowrap text-text-3">from {v.source}</span>}</span>
        <span className="flex flex-wrap gap-1.5 md:justify-end">{v.signals.map((s) => <span key={s} className="whitespace-nowrap rounded-full bg-tint px-2.5 py-0.5 text-[12px] font-medium text-tint-ink">{signalName(s)}</span>)}</span>
      </button>
      {open && <div id={id} className="bg-page px-5 pb-5 pt-3 md:pl-[165px]"><Path id={v.visit} /></div>}
    </li>
  );
}

/** One choice of period and sign. A new choice is a new list, so nothing of the old one can stay under it. */
function Visits({ query }: { query: string }) {
  const first = useApi<List>(`/visits?${query}`, 30_000), [more, setMore] = useState<Visit[]>([]), [end, setEnd] = useState(false), [busy, setBusy] = useState(false), [problem, setProblem] = useState(false);
  // The first page is read again and again. Once older ones are open, a visit that moved from one to the other must not stand there twice.
  const rows = [...(first.data?.visits ?? []), ...more].filter((v, i, all) => all.findIndex((x) => x.visit === v.visit) === i).sort((a, b) => b.visit - a.visit);
  const older = async () => {
    setBusy(true); setProblem(false);
    try {
      const r = await fetch(`/api/visits?${query}&before=${rows.at(-1)!.visit}`);
      if (!r.ok) throw new Error("not read");
      const next = (await r.json()) as List;
      setMore((m) => [...m, ...next.visits]);
      if (next.visits.length < next.page_size) setEnd(true);
    } catch { setProblem(true); } finally { setBusy(false); }
  };
  return (
    <Show of={first}>{({ found, page_size }) => (<>
      <Section title={`${count(found)} ${found === 1 ? "visit" : "visits"}`} note="Newest first, read again every 30 seconds. Tap a visit to see each step." flush>
        {rows.length === 0 ? <Nothing>No visit like this in this time.</Nothing> : <ul>{rows.map((v) => <Row key={v.visit} v={v} />)}</ul>}
      </Section>
      {problem && <Say tone="problem">The older visits could not be read. Try again shortly.</Say>}
      {!end && rows.length >= page_size && rows.length < found && <button type="button" className="btn" disabled={busy} onClick={() => void older()}>{busy ? "One moment" : "Older"}</button>}
    </>)}</Show>
  );
}

function Screen() {
  const asked = useSearchParams(), wanted = asked?.get("signal") ?? "", span = Number(asked?.get("days"));
  const [days, setDays] = useState<number>(DAYS.some(([d]) => d === span) ? span : 7), [signal, setSignal] = useState<string>(wanted in SIGNALS ? wanted : "");
  const query = `days=${days}${signal && `&signal=${signal}`}`;
  return (
    <Page title="Visits" lead="Every move of one visit after the other, without a name. A visit ends with its browser tab, and nobody is followed to another day." tools={<Seg label="Period" value={days} options={DAYS} onChange={setDays} />}>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2"><Choice label="Sign" value={signal} options={OPTIONS} onChange={setSignal} />{signal && <p className="max-w-[60ch] pb-2.5 text-[14px] text-text-2">{SIGNALS[signal as Signal].what}</p>}</div>
      <Visits key={query} query={query} />
      <p className="max-w-[92ch] text-[12.5px] text-text-3">Never kept here: who it was, an email, an address, or any word they typed. Browsers of our own team that were opened once with ?team=1 are left out.</p>
    </Page>
  );
}
export default function VisitsPage() { return <Suspense><Screen /></Suspense>; }
