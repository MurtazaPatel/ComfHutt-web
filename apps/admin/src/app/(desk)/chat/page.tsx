"use client";

import { useState } from "react";
import { useMay } from "@/components/Desk";
import { Choice, DAYS, Page, Ranked, Say, Section, Seg, Show, Stat, Stats } from "@/components/ui";
import { useApi, useChange } from "@/lib/api";
import { capital, CHAT_LANG, count, percent, seconds, topicName, usd } from "@/lib/words";

interface Part { kind: "effort" | "lang"; name: string; questions: number; usd?: number; first_p50: number | null; first_p95: number | null; total_p50: number | null; total_p95: number | null }
interface Chat {
  questions: number; team_questions?: number; team_usd?: number; answered: number; declined: number; failed: number; left: number; rested: number; claim_checks: number; from_store: number; usd?: number; lines_shown: number; lines_refused: number;
  parts: Part[]; topics: { topic: string; questions: number; unanswered: number }[]; failures: { failure: string; n: number }[]; projects: { project_id: string; name: string | null; questions: number }[];
}
const EFFORTS = [["", "All levels"], ["instant", "Instant"], ["medium", "Medium"], ["high", "High"]] as const;
const LANGS = [["", "All languages"], ["en", "English"], ["gu", "Gujarati"], ["hi", "Hindi"]] as const;

/** Hands the text to the browser as a file. */
function save(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" })), link = document.createElement("a");
  link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ChatPage() {
  const [days, setDays] = useState<number>(7), [effort, setEffort] = useState<string>(""), [lang, setLang] = useState<string>(""), [typed, setTyped] = useState(""), [project, setProject] = useState("");
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null);
  const may = useMay(), change = useChange();
  const query = new URLSearchParams(Object.entries({ days: String(days), effort, lang, project }).filter(([, v]) => v !== ""));
  const chat = useApi<Chat>(`/chat?${query}`);
  const exportTopics = async () => {
    setBusy(true); setProblem(null);
    try { const file = await change<{ name: string; csv: string }>("/export", { what: "topics", days }); save(file.name, file.csv); }
    catch (e) { setProblem((e as Error).message); }
    finally { setBusy(false); }
  };
  return (
    <Page title="Chat" lead="Counts only. No question, answer or person is shown here." tools={<Seg label="Period" value={days} options={DAYS} onChange={setDays} />}>
      <div className="flex flex-wrap items-end gap-3">
        <Choice label="Level" value={effort} options={EFFORTS} onChange={setEffort} />
        <Choice label="Language" value={lang} options={LANGS} onChange={setLang} />
        <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); setProject(typed.trim()); }}>
          <div><label htmlFor="project" className="mb-1 block text-[12px] font-semibold text-text-2">Project number</label>
            <input id="project" className="field max-w-[150px]" inputMode="numeric" pattern="\s*[0-9]{0,10}\s*" title="Digits only" value={typed} onChange={(e) => setTyped(e.target.value)} /></div>
          <button type="submit" className="btn">Show</button>
        </form>
        {may("numbers.export") && <button type="button" className="btn" disabled={busy} onClick={() => void exportTopics()}>{busy ? "One moment" : "Export topics"}</button>}
        {may("numbers.export") && <p className="max-w-[34ch] text-[12.5px] text-text-3">The file holds all topics of the period, whatever is chosen here.</p>}
      </div>
      {problem && <Say tone="problem">{problem}</Say>}
      <Show of={chat}>{(c) => {
        const money = c.usd !== undefined, ended = c.answered + c.declined + c.failed, levels = c.parts.filter((p) => p.kind === "effort"), languages = c.parts.filter((p) => p.kind === "lang");
        return (<>
          <Stats>
            <Stat label="Questions" value={count(c.questions)} note={c.team_questions ? `And ${count(c.team_questions)} of our own team, not in these numbers` : undefined} />
            <Stat label="Answered" value={count(c.answered)} note={ended > 0 ? `${percent(c.answered, ended)} of finished questions` : undefined} />
            <Stat label="Failed" value={count(c.failed)} note={ended > 0 ? `${percent(c.failed, ended)} of finished questions` : undefined} />
            <Stat label="Declined" value={count(c.declined)} />
            <Stat label="Left before the end" value={count(c.left)} note={c.questions > 0 ? `${percent(c.left, c.questions)} of all questions` : undefined} />
            <Stat label="From the records only" value={count(c.rested)} note="Answered while the AI rested" />
            {money && <Stat label="AI money" value={usd(c.usd)} note={c.team_usd ? `And ${usd(c.team_usd)} for our own team` : undefined} />}
            <Stat label="Lines the checks refused" value={count(c.lines_refused)} note={c.lines_shown + c.lines_refused > 0 ? `${percent(c.lines_refused, c.lines_shown + c.lines_refused)} of all lines` : "No lines yet"} />
          </Stats>
          <Section title="By level" note="p50: half of people waited less than this. p95: 19 of 20 people waited less than this." flush={levels.length > 0}>
            {levels.length === 0 ? <p className="text-[14px] text-text-2">No questions in this time.</p> : (
              <table className="table min-w-[560px]"><thead><tr><th scope="col">Level</th><th scope="col" className="r">Questions</th><th scope="col" className="r">First words p50</th><th scope="col" className="r">First words p95</th><th scope="col" className="r">Full answer p50</th><th scope="col" className="r">Full answer p95</th>{money && <th scope="col" className="r">AI money</th>}</tr></thead>
                <tbody>{levels.map((p) => <tr key={p.name}><th scope="row">{capital(p.name)}</th><td className="r">{count(p.questions)}</td><td className="r">{seconds(p.first_p50)}</td><td className="r">{seconds(p.first_p95)}</td><td className="r">{seconds(p.total_p50)}</td><td className="r">{seconds(p.total_p95)}</td>{money && <td className="r">{usd(p.usd)}</td>}</tr>)}</tbody></table>)}
          </Section>
          <div className="grid items-start gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-4">
          <Section title="By language" flush={languages.length > 0}>
            {languages.length === 0 ? <p className="text-[14px] text-text-2">No questions in this time.</p> : (
              <table className="table"><thead><tr><th scope="col">Language</th><th scope="col" className="r">Questions</th>{money && <th scope="col" className="r">AI money</th>}</tr></thead>
                <tbody>{languages.map((p) => <tr key={p.name}><th scope="row">{CHAT_LANG[p.name] ?? p.name}</th><td className="r">{count(p.questions)}</td>{money && <td className="r">{usd(p.usd)}</td>}</tr>)}</tbody></table>)}
          </Section>
          <Section title="Failures"><Ranked empty="No failures in this time." show={count} rows={c.failures.map((f) => ({ name: capital(f.failure), value: f.n }))} /></Section>
          <Section title="Projects"><Ranked empty="No questions about one project in this time." show={count} rows={c.projects.map((p) => ({ name: p.name ? `${p.name} (${p.project_id})` : `Project ${p.project_id}`, value: p.questions }))} /></Section>
          </div>
          <Section title="Topics" note="One question can have more than one topic." flush={c.topics.length > 0}>
            {c.topics.length === 0 ? <p className="text-[14px] text-text-2">No topics in this time.</p> : (
              <table className="table"><thead><tr><th scope="col">Topic</th><th scope="col" className="r">Questions</th><th scope="col" className="r">Not answered or left</th></tr></thead>
                <tbody>{c.topics.map((t) => <tr key={t.topic}><th scope="row">{topicName(t.topic)}</th><td className="r">{count(t.questions)}</td><td className="r">{count(t.unanswered)}</td></tr>)}</tbody></table>)}
          </Section>
          </div>
          <Say>Thumbs up and down are not collected yet.</Say>
        </>);
      }}</Show>
    </Page>
  );
}
