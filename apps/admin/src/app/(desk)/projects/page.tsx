"use client";

import { useState } from "react";
import { useMay } from "@/components/Desk";
import { Ask, More, Nothing, Page, Say, Section, Seg, Show } from "@/components/ui";
import { useApi, useChange } from "@/lib/api";
import { atTime, capital, count, onDay, who } from "@/lib/words";

interface Project {
  project_id: string; name: string; builder: string | null; area: string | null; band: string | null; display_mode: string; graded_at: string | null; records_at: string | null;
  why_not: string | null; hidden_reason: string | null; hidden_at: string | null; missing: string[];
}
interface Projects { page_size: number; old_days: number; counts: { all: number; hidden: number; not_graded: number; old: number }; found: number; projects: Project[] }
interface Run { run_id: string; status: string; started_at: string; finished_at: string | null; projects_total: number | null; graded: number | null; not_graded: number | null; failed: number | null; method: string | null; contracts_version: string | null }
type Intent = "own_use" | "rental" | "growth";
interface Engine {
  serving: string | null; pinned: string | null; runs: Run[]; wishes: { at: string; who: string; project_id: string; reason: string | null }[];
  method: { version: string; hash: string; order: string[]; weights: Record<Intent, number[]> };
}
type State = "all" | "hidden" | "not_graded" | "old";
type Doing = { what: "hide" | "restore" | "regrade"; project: Project } | { what: "pin"; run: string | null } | null;

const INTENTS: [Intent, string][] = [["own_use", "Own use"], ["rental", "Rental"], ["growth", "Growth"]];
const CHECKS: Record<string, string> = { L: "Legal record", D: "Construction and delivery", B: "Builder track record", C: "Paperwork and filings", X: "Neighbourhood", P: "Price", Z: "Land potential" };
const day = (v: string | null) => (v ? onDay(v) : "Not known");

function Act({ doing, onClose, onDone }: { doing: NonNullable<Doing>; onClose: () => void; onDone: (notice: string | null) => void }) {
  const change = useChange();
  if (doing.what === "pin") return (
    <Ask title={doing.run ? "Show this run to the public" : "Go back to the newest run"} text={doing.run ? `Run ${doing.run.slice(0, 8)}. The public sees its grades until this is changed.` : "The public sees the newest finished run again."} action={doing.run ? "Show this run" : "Use the newest"} onClose={onClose}
      onDo={async (reason) => { const r = await change<{ website_told: boolean }>("/engine/pin", { run: doing.run, reason }); onDone(r.website_told ? null : "The run is changed. The website could not be told, so old pages may stay for up to an hour."); }} />
  );
  const { what, project: p } = doing;
  const title = { hide: "Hide", restore: "Bring back", regrade: "Ask for a new grade" }[what];
  const text = { hide: "The public no longer sees this project.", restore: "The public sees this project again.", regrade: "A wish is written down. Nobody is told by email, and it does not start a run." }[what];
  return (
    <Ask title={`${title}: ${p.name}`} text={text} action={title} danger={what === "hide"} onClose={onClose}
      onDo={async (reason) => {
        const r = await change<{ website_told?: boolean }>(`/projects/${p.project_id}/${what}`, { reason });
        onDone(what === "regrade" ? "The wish is written down." : r.website_told !== false ? null
          : what === "hide" ? "Hidden. The website could not be told, so the page may stay for up to an hour." : "Brought back. The website could not be told, so the page may stay hidden for up to an hour.");
      }} />
  );
}

/** The letter is written, so the colour only helps the eye. */
const Chip = ({ band }: { band: string }) => <span className={`inline-grid h-8 min-w-[38px] place-items-center rounded-[9px] px-2 font-bold ${/^[AB]/.test(band) ? "bg-tint text-tint-ink" : "bg-warning-tint text-warning"}`}>{band}</span>;

export default function ProjectsPage() {
  const may = useMay(), write = may("projects.write");
  const [typed, setTyped] = useState(""), [search, setSearch] = useState(""), [state, setState] = useState<State>("all"), [page, setPage] = useState(0);
  const [doing, setDoing] = useState<Doing>(null), [notice, setNotice] = useState<string | null>(null);
  const projects = useApi<Projects>(`/projects?${new URLSearchParams({ state, page: String(page), ...(search && { search }) })}`), engine = useApi<Engine>("/engine");
  const done = (said: string | null) => { setNotice(said); projects.reload(); engine.reload(); };
  const counts = projects.data?.counts, n = (v: number | undefined) => (v === undefined ? "" : ` ${count(v)}`);
  const states = [["all", `All${n(counts?.all)}`], ["hidden", `Hidden${n(counts?.hidden)}`], ["not_graded", `Not graded${n(counts?.not_graded)}`], ["old", `Old records${n(counts?.old)}`]] as const;
  return (
    <Page title="Projects" lead="What the public sees, and the runs that grade it.">
      {notice && <Say tone="watch">{notice}</Say>}
      <div className="flex flex-wrap items-center gap-3">
        <form className="flex min-w-0 flex-1 basis-[280px] items-center gap-2" onSubmit={(e) => { e.preventDefault(); setSearch(typed.trim()); setPage(0); }}>
          <div className="min-w-0 flex-1"><label htmlFor="search" className="sr-only">Project name, builder or number</label>
            <input id="search" type="search" placeholder="Name, builder or number" className="field" maxLength={80} value={typed} onChange={(e) => setTyped(e.target.value)} /></div>
          <button type="submit" className="btn">Search</button>
        </form>
        <Seg label="Show" value={state} options={states} onChange={(v) => { setState(v); setPage(0); }} />
      </div>
      <Show of={projects}>{(d) => {
        const pages = Math.max(1, Math.ceil(d.found / d.page_size));
        return (
          <Section title="On the site" note={`${count(d.found)} found. Old records: read more than ${d.old_days} days ago.`} flush>
            {d.projects.length === 0 ? <Nothing>No project matches.</Nothing> : (
              <table className="table min-w-[780px]">
                <thead><tr><th scope="col">Project</th><th scope="col">Grade</th><th scope="col">Graded</th><th scope="col">Records read</th><th scope="col">Missing checks</th><th scope="col">Status</th>{write && <th scope="col" className="act"><span className="sr-only">Actions</span></th>}</tr></thead>
                <tbody>{d.projects.map((p) => <tr key={p.project_id}>
                  <td className="min-w-[190px] md:min-w-[230px]"><p className="font-semibold">{p.name}</p><p className="text-[13px] text-text-2">{p.builder ?? "Builder not known"}, {p.area ?? "area not known"}</p><p className="num text-[12px] text-text-3">{p.project_id}</p></td>
                  <td>{p.display_mode === "not_graded" || !p.band ? <div className="min-w-[110px]"><p>No grade</p>{p.why_not && <p className="text-[12px] text-text-3">{capital(p.why_not)}</p>}</div> : <Chip band={p.band} />}</td>
                  <td className="whitespace-nowrap">{day(p.graded_at)}</td>
                  <td className="whitespace-nowrap">{day(p.records_at)}</td>
                  <td>{p.missing.length ? p.missing.join(", ") : "None"}</td>
                  <td>{p.hidden_at ? <div className="min-w-[140px]"><p className="font-semibold text-danger">Hidden</p><p className="text-[13px] text-text-2">{p.hidden_reason ?? "Reason not known"}</p></div> : <span className="font-semibold text-green-dark">Shown</span>}</td>
                  {write && <td className="act"><More label={`Actions for ${p.name}`} items={[
                    { text: "Ask for a new grade", label: `Ask for a new grade: ${p.name}`, onDo: () => setDoing({ what: "regrade", project: p }) },
                    p.hidden_at ? { text: "Bring back", label: `Bring back: ${p.name}`, onDo: () => setDoing({ what: "restore", project: p }) } : { text: "Hide", label: `Hide: ${p.name}`, danger: true, onDo: () => setDoing({ what: "hide", project: p }) },
                  ]} /></td>}
                </tr>)}</tbody>
              </table>)}
            {(pages > 1 || page > 0) && <div className="sticky left-0 flex items-center justify-between gap-3 border-t border-line px-5 py-3">
              <button type="button" className="btn" disabled={page === 0} onClick={() => setPage(page - 1)}>Back</button>
              <span className="num text-[13px] text-text-2">Page {page + 1} of {pages}</span>
              <button type="button" className="btn" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>}
          </Section>
        );
      }}</Show>
      <Show of={engine}>{(e) => (<>
        <Section title="Grading runs" note={e.pinned ? "A chosen run is shown to the public. Newer runs do not replace it." : "The public sees the newest finished run."} flush
          tools={write && e.pinned ? <button type="button" className="btn" onClick={() => setDoing({ what: "pin", run: null })}>Back to the newest</button> : undefined}>
          {e.runs.length === 0 ? <Nothing>No runs yet.</Nothing> : (
            <table className="table tight min-w-[860px]">
              <thead><tr><th scope="col">Run</th><th scope="col">Status</th><th scope="col">Started</th><th scope="col">Finished</th><th scope="col" className="r">Projects</th><th scope="col" className="r">Graded</th><th scope="col" className="r">Not graded</th><th scope="col" className="r">Failed</th><th scope="col">Method</th>{write && <th scope="col" className="act"><span className="sr-only">Actions</span></th>}</tr></thead>
              <tbody>{e.runs.map((r) => <tr key={r.run_id}>
                <td><p className="num">{r.run_id.slice(0, 8)}</p>{r.run_id === e.serving && <p className="whitespace-nowrap font-semibold text-green-dark">The public sees this</p>}</td>
                <td>{capital(r.status)}</td>
                <td className="whitespace-nowrap">{atTime(r.started_at)}</td>
                <td className="whitespace-nowrap">{r.finished_at ? atTime(r.finished_at) : "Not finished"}</td>
                <td className="r">{count(r.projects_total)}</td><td className="r">{count(r.graded)}</td><td className="r">{count(r.not_graded)}</td><td className="r">{count(r.failed)}</td>
                <td className="num" title={r.method ?? undefined}>{r.method?.slice(0, 12) ?? "Not known"}</td>
                {write && <td className="act">{r.status === "complete" && r.run_id !== e.pinned && <More label={`Actions for run ${r.run_id.slice(0, 8)}`} items={[{ text: "Show this run", label: `Show this run: ${r.run_id.slice(0, 8)}`, onDo: () => setDoing({ what: "pin", run: r.run_id }) }]} />}</td>}
              </tr>)}</tbody>
            </table>)}
        </Section>
        <Section title="Wishes for a new grade" note="A wish is written down here. Nobody is told by email, and it does not start a run." flush={e.wishes.length > 0}>
          {e.wishes.length === 0 ? <p className="text-[14px] text-text-2">No wishes yet.</p> : (
            <table className="table min-w-[520px]"><thead><tr><th scope="col">Time</th><th scope="col">Who</th><th scope="col">Project</th><th scope="col">Why</th></tr></thead>
              <tbody>{e.wishes.map((w) => <tr key={`${w.at}${w.project_id}`}><td className="whitespace-nowrap">{atTime(w.at)}</td><td>{who(w.who)}</td><td className="num">{w.project_id}</td><td>{w.reason ?? "Not known"}</td></tr>)}</tbody></table>)}
        </Section>
        <Section title="How much each check counts" note="Shown only. Weights change through the method's own process, never here. These are the weights for homes. Commercial, industrial and land projects count differently." flush>
          <table className="table"><caption className="px-5 py-2 text-left text-[12px] text-text-3">Method {e.method.version}, <span className="break-all">{e.method.hash.slice(0, 12)}</span></caption>
            <thead><tr><th scope="col">Check</th>{INTENTS.map(([key, name]) => <th scope="col" key={key} className="r">{name}</th>)}</tr></thead>
            <tbody>{e.method.order.map((code, i) => <tr key={code}><th scope="row">{CHECKS[code] ?? code}</th>{INTENTS.map(([key]) => <td key={key} className="r">{Math.round(e.method.weights[key][i] * 100)}%</td>)}</tr>)}</tbody></table>
        </Section>
      </>)}</Show>
      <Say>Disputes arrive by email and are not in the database yet. Projects marked as wrong in the feedback box are under Support.</Say>
      {doing && <Act doing={doing} onClose={() => setDoing(null)} onDone={done} />}
    </Page>
  );
}
