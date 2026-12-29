"use client";

import { useState } from "react";
import Link from "next/link";
import { Page, Say, Section, Seg, Show } from "@/components/ui";
import { useApi, useChange } from "@/lib/api";
import { atTime, count, onDay, who } from "@/lib/words";

type Sure = "clear" | "chance" | "few" | "new";
interface Fact { id: string; name: string; now: string; before: string | null; change: string | null; sure: Sure; page: string }
interface Line { kind: "changed" | "reason" | "unknown" | "try"; parts: { text: string; fact?: string }[]; facts: string[]; sure: Sure | "guess" }
type Score = { state: "waiting"; until: string } | { state: "worked" | "no_change" | "other_way" | "too_few"; before: number; after: number };
interface Brief { id: number | null; at: string; who: string; topic: Topic; days: number; to: string; lines: Line[]; facts: Fact[]; usd: number; measure: string | null; tried_at: string | null; score: Score | null; /** Not sent by an older server. */ by_ai?: boolean }
interface Briefs { briefs: Brief[]; money: { today: number; limit: number; most: number }; ai: boolean }
interface Answer { brief: Brief; by_ai: boolean; reused: boolean; note: string | null }
type Topic = "all" | "visitors" | "chat" | "projects" | "money";

const TOPICS = [["all", "All"], ["visitors", "Visitors"], ["chat", "Chat"], ["projects", "Projects"], ["money", "Money"]] as const;
const SPANS = [[1, "Yesterday"], [7, "7 days"], [30, "30 days"], [90, "90 days"]] as const;
const PARTS = [["changed", "What changed"], ["reason", "A likely reason"], ["unknown", "What we cannot say yet"], ["try", "One thing to try"]] as const;
const SURE: Record<Line["sure"], string> = { clear: "Clear", chance: "No clear change", few: "Too few to tell", new: "Nothing to compare with", guess: "A guess" };
const cents = (v: number) => (v === 0 ? "Free" : v < 0.01 ? "Under $0.01" : `$${v.toFixed(2)}`);
const topicOf = (t: Topic) => t === "all" ? "Everything" : TOPICS.find(([k]) => k === t)![1];
const spanOf = (b: Brief) => (b.days === 1 ? onDay(b.to) : `${b.days} days to ${onDay(b.to)}`);

const Chip = ({ sure }: { sure: Line["sure"] }) => <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium ${sure === "clear" ? "bg-tint text-tint-ink" : sure === "guess" ? "bg-warning-tint text-warning" : "bg-soft text-text-2"}`}>{SURE[sure]}</span>;

/** Counted again after the same number of whole days. Never judged by the AI. */
function Mark({ b }: { b: Brief }) {
  if (!b.tried_at || !b.score) return null;
  const s = b.score;
  if (s.state === "waiting") return <p className="text-[14px] text-text-2">Trying it since {onDay(b.tried_at)}. The result comes on {onDay(s.until)}, counted by code.</p>;
  const [name, tone] = { worked: ["It worked", "text-green-dark"], no_change: ["No clear change", ""], other_way: ["It went the other way", "text-danger"], too_few: ["Too few to tell", ""] }[s.state];
  return <p className="text-[14px] text-text-2"><b className={`font-semibold ${tone || "text-text"}`}>{name}.</b> {b.measure ? b.measure.charAt(0).toUpperCase() + b.measure.slice(1) : "The number"}: {count(s.before)} in the {b.days === 1 ? "day" : `${b.days} days`} before, {count(s.after)} after. Other things may have changed in the same days.</p>;
}

function Sheet({ b, onTried }: { b: Brief; onTried: () => void }) {
  const change = useChange(), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null), [open, setOpen] = useState(false), facts = new Map(b.facts.map((f) => [f.id, f]));
  const tried = async () => {
    setBusy(true); setProblem(null);
    try { await change(`/briefs/${b.id}/try`, {}); onTried(); } catch (e) { setProblem((e as Error).message); } finally { setBusy(false); }
  };
  return (<>
    <div className="space-y-6">{PARTS.map(([kind, title]) => { const lines = b.lines.filter((l) => l.kind === kind); return lines.length > 0 && (
      <section key={kind} className={kind === "try" ? "rounded-control border border-line bg-side p-4" : ""}><h3 className="mb-2 text-[13px] font-medium text-text-3">{title}</h3>
        <ul className="space-y-2.5">{lines.map((l, i) => <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><p className="max-w-[68ch] text-[16px] leading-relaxed">{l.parts.map((p, k) => { const f = p.fact ? facts.get(p.fact) : undefined; return f
          ? <Link key={k} href={f.page} title={`${f.name}. Opens the page it comes from.`} className="font-semibold underline decoration-green-mid decoration-2 underline-offset-4 hover:bg-tint">{p.text}</Link> : <span key={k}>{p.text}</span>; })}</p>{kind !== "try" && kind !== "unknown" && <Chip sure={l.sure} />}</li>)}</ul>
        {kind === "try" && b.id !== null && b.measure && <div className="mt-3 space-y-2">{b.tried_at ? <Mark b={b} /> : <div className="flex flex-wrap items-center gap-3"><button type="button" className="btn" disabled={busy} onClick={() => void tried()}>{busy ? "One moment" : "We are trying this"}</button><p className="max-w-[52ch] text-[13px] text-text-2">Then CRUX counts {b.measure} again after {b.days === 1 ? "a day" : `${b.days} days`} and says here whether it helped.</p></div>}{problem && <Say tone="problem">{problem}</Say>}</div>}
      </section>); })}</div>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-5 min-h-11 cursor-pointer text-[14px] font-semibold underline underline-offset-4">{open ? "Hide the numbers" : `Show the ${count(b.facts.length)} numbers behind it`}</button>
    {open && <div className="overflow-x-auto"><table className="table min-w-[560px]"><thead><tr><th scope="col">Number</th><th scope="col" className="r">Now</th><th scope="col" className="r">Before</th><th scope="col">How sure is the change</th></tr></thead>
      <tbody>{b.facts.map((f) => <tr key={f.id}><th scope="row"><Link href={f.page} className="underline decoration-edge underline-offset-4">{f.name}</Link></th><td className="r">{f.now}</td><td className="r">{f.before ?? "Not known"}</td><td><Chip sure={f.sure} /></td></tr>)}</tbody></table></div>}
  </>);
}

export default function BriefPage() {
  const [topic, setTopic] = useState<Topic>("all"), [days, setDays] = useState<number>(7), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null), [answer, setAnswer] = useState<Answer | null>(null), [shown, setShown] = useState<number | null>(null);
  const all = useApi<Briefs>("/briefs"), change = useChange();
  const write = async () => {
    setBusy(true); setProblem(null);
    try { setAnswer(await change<Answer>("/briefs", { topic, days })); setShown(null); all.reload(); } catch (e) { setProblem((e as Error).message); } finally { setBusy(false); }
  };
  // The list is read again after a mark, so the brief on screen is taken from it when it is there.
  const now = answer && (all.data?.briefs.find((b) => b.id !== null && b.id === answer.brief.id) ?? answer.brief);
  return (
    <Page title="Brief" lead="Ask at any time what the numbers say. The AI writes the words. Every number is put in by our own code.">
      <Section title="Write a brief">
        <div className="flex flex-wrap items-center gap-3"><Seg label="About" value={topic} options={TOPICS} onChange={setTopic} /><Seg label="Period" value={days} options={SPANS} onChange={setDays} /><button type="button" className="btn btn-main" disabled={busy} onClick={() => void write()}>{busy ? "Writing" : "Write it"}</button></div>
        <p role="status" className="mt-3 text-[13px] text-text-2">{busy ? "Reading the numbers and writing. This can take up to a minute." : all.data ? `At most $${all.data.money.most.toFixed(2)} for one brief. $${all.data.money.today.toFixed(2)} of $${all.data.money.limit.toFixed(2)} used today. Free when no number has changed.${all.data.ai ? "" : " The AI is not ready now, so code writes the lines."}` : "Whole days up to last midnight."}</p>
        {problem && <div className="mt-3"><Say tone="problem">{problem}</Say></div>}
      </Section>
      {answer && now && <Section title={`${topicOf(now.topic)}, ${spanOf(now)}`} note={`${answer.by_ai ? "Written by AI, checked by code" : "Written by code"}. ${answer.reused ? "" : `${cents(now.usd)}. `}${answer.note ?? ""}`}><Sheet key={now.id ?? "free"} b={now} onTried={all.reload} /></Section>}
      <Show of={all}>{({ briefs }) => { const rest = briefs.filter((b) => b.id !== now?.id); return (
        <Section title="Earlier briefs" note="And whether the things we tried helped." flush>
          {rest.length === 0 ? <p className="px-5 pb-5 text-[14px] text-text-2">None yet.</p> : <ul>{rest.map((b) => { const open = shown === b.id; return <li key={b.id} className="border-t border-line first:border-t-0">
            <button type="button" aria-expanded={open} onClick={() => setShown(open ? null : b.id)} className="flex min-h-11 w-full cursor-pointer flex-wrap items-baseline justify-between gap-x-5 gap-y-1 px-5 py-3.5 text-left text-[14px] hover:bg-page"><span className="font-medium">{topicOf(b.topic)}, {spanOf(b)}</span><span className="text-text-2">{atTime(b.at)}, {who(b.who)}, {b.by_ai === false ? "written by code" : "written by AI"}, {cents(b.usd)}</span></button>
            {b.score && !open && <div className="px-5 pb-3.5"><Mark b={b} /></div>}
            {open && <div className="px-5 pb-5"><Sheet b={b} onTried={all.reload} /></div>}</li>; })}</ul>}
        </Section>); }}</Show>
      <p className="max-w-[92ch] text-[12.5px] text-text-3">The AI gets totals only: no visit, no person and no question. A line in which it writes a number itself is thrown away. &quot;Clear&quot; means a change this big comes from chance about once in a hundred times.</p>
    </Page>
  );
}
