"use client";

import { useState, type ReactNode } from "react";
import { useMay } from "@/components/Desk";
import { Ask, Page, Say, Section, Show } from "@/components/ui";
import { useApi, useChange } from "@/lib/api";
import { said, type Control, type Flag, type Notice } from "@/lib/controls";
import { atTime } from "@/lib/words";

interface Answer { up_to_date: boolean; read_at: string | null; controls: Control[] }

const GROUPS: [string, (key: string) => boolean][] = [["Chat", (k) => k.startsWith("chat.")], ["Money", (k) => k.startsWith("money.")], ["Website", (k) => k.startsWith("site.")], ["New parts, step by step", (k) => k.startsWith("flag.")]];

/** The time a browser field holds has no zone. Staff think in Indian time, wherever their computer is set. */
const toField = (iso: string) => new Date(Date.parse(iso) + 330 * 60_000).toISOString().slice(0, 16);
const fromField = (v: string) => { const at = Date.parse(`${v}:00+05:30`); return Number.isFinite(at) ? new Date(at).toISOString() : ""; };

function Edit({ control: c, onClose, onDone }: { control: Control; onClose: () => void; onDone: () => void }) {
  const change = useChange();
  const [draft, setDraft] = useState<unknown>(() => c.kind === "switch" ? !c.value : c.kind === "notice" ? (c.value ?? { en: "", gu: "", tone: "info", until: new Date(Date.now() + 86_400_000).toISOString() }) : c.value);
  const n = draft as Notice, f = draft as Flag, set = (part: object) => setDraft({ ...(draft as object), ...part });
  const within = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
  const ready = c.kind === "switch" || (c.kind === "number" ? within(draft, c.min ?? 0, c.max ?? Infinity) : c.kind === "flag" ? within(f.percent, 0, 100) && Number.isInteger(f.percent) : n.en.trim().length >= 5 && n.until !== "");
  const label = (id: string, text: string, field: ReactNode) => <div><label htmlFor={id} className="mb-1 block text-[13px] font-semibold">{text}</label>{field}</div>;
  return (
    <Ask title={c.kind === "switch" ? `Switch ${c.label} ${c.value ? "off" : "on"}` : `Change: ${c.label}`} text={c.help} action={c.kind === "switch" ? `Switch ${c.value ? "off" : "on"}` : "Save"} danger={c.kind === "switch" && c.value === true} ready={ready} onClose={onClose}
      onDo={async (reason) => { await change(`/controls/${c.key}`, { value: draft, version: c.version, reason }); onDone(); }}>
      {c.kind === "number" && label("value", `${c.unit === "USD" ? "US dollars a day" : "Number"}, from ${c.min} to ${c.max}`, <input id="value" className="field" type="number" inputMode="decimal" min={c.min ?? undefined} max={c.max ?? undefined} step={c.unit === "USD" ? "0.5" : "1"} defaultValue={c.value === null ? "" : String(c.value)} onChange={(e) => setDraft(e.target.value === "" ? null : Number(e.target.value))} />)}
      {c.kind === "flag" && <>
        <label className="flex min-h-11 items-center gap-3 text-[14px]"><input type="checkbox" className="size-5 accent-green-mid" checked={f.on} onChange={(e) => set({ on: e.target.checked })} />Show it</label>
        {label("percent", "To how many of 100 visitors", <input id="percent" className="field" type="number" min={0} max={100} step={1} defaultValue={f.percent} onChange={(e) => set({ percent: e.target.value === "" ? NaN : Number(e.target.value) })} />)}</>}
      {c.kind === "notice" && <>
        {label("en", "English, one line, no link", <input id="en" className="field" maxLength={160} value={n.en} onChange={(e) => set({ en: e.target.value })} />)}
        {label("gu", "Gujarati (empty: the English line is shown)", <input id="gu" lang="gu" className="field" maxLength={160} value={n.gu} onChange={(e) => set({ gu: e.target.value })} />)}
        {label("tone", "Kind", <select id="tone" className="field" value={n.tone} onChange={(e) => set({ tone: e.target.value })}><option value="info">Information</option><option value="problem">Something does not work</option></select>)}
        {label("until", "Until (Indian time)", <input id="until" className="field" type="datetime-local" defaultValue={toField(n.until)} onChange={(e) => set({ until: fromField(e.target.value) })} />)}</>}
    </Ask>
  );
}

type Doing = { what: "edit" | "undo" | "reset"; control: Control } | null;

export default function ControlsPage() {
  const answer = useApi<Answer>("/controls", 30_000), may = useMay(), change = useChange();
  const [doing, setDoing] = useState<Doing>(null), [problem, setProblem] = useState<string | null>(null), [busy, setBusy] = useState<string | null>(null);
  const done = () => { setProblem(null); answer.reload(); };
  const undo = async (c: Control) => {
    setBusy(c.key);
    try { await change(`/controls/${c.key}/undo`, { version: c.version }); done(); } catch (e) { setProblem(`${c.label}: ${(e as Error).message}`); answer.reload(); } finally { setBusy(null); }
  };
  return (
    <Page title="Controls" lead="A change holds within 30 seconds, without a deploy. A page someone has open shows it within about a minute. You may be asked to confirm that it is you.">
      {problem && <Say tone="problem">{problem}</Say>}
      <Show of={answer}>{({ up_to_date, read_at, controls }) => (<>
        {!up_to_date && <Say tone="problem">The settings could not be read just now. The site keeps the last good values{read_at ? ` of ${atTime(read_at)}` : ", which are the server's own"}.</Say>}
        {GROUPS.map(([title, mine]) => <Section key={title} title={title} flush>
          <ul className="divide-y divide-line border-t border-line">{controls.filter((c) => mine(c.key)).map((c) => (
            <li key={c.key} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
              <div className="min-w-0 flex-1 basis-[300px]">
                <h3 className="text-[15px] font-semibold">{c.label}</h3>
                <p className="max-w-[62ch] text-[13px] text-text-2">{c.help}</p>
                {!c.wired && <p className="mt-1 text-[13px] font-medium text-warning">Kept, but nothing obeys it yet: this part of CRUX is not live.</p>}
                {c.ignored && <p className="mt-1 text-[13px] font-medium text-danger">The stored value is outside the limits, so the server uses the one shown here.</p>}
                <p className="mt-1 break-words text-[12px] text-text-3">{c.version === 0 ? "Never changed here. This is the server's own value." : `Changed ${atTime(c.changed_at)} by ${c.changed_by}. ${c.reason}`}</p>
              </div>
              <p className={`max-w-full break-words text-[15px] sm:max-w-[300px] font-semibold ${c.kind === "switch" ? (c.value ? "text-green-dark" : "text-text-2") : ""}`}>{said(c, c.value)}</p>
              {may(c.write) && <div className="flex flex-wrap items-center gap-2">
                {c.version > 0 && <button type="button" className="btn" disabled={busy === c.key} onClick={() => void undo(c)} aria-label={`Undo the last change: ${c.label}`}>Undo</button>}
                {c.from === "staff" && <button type="button" className="btn" onClick={() => setDoing({ what: "reset", control: c })} aria-label={`Back to the server's value: ${c.label}`}>Server value</button>}
                {c.kind === "switch"
                  ? <button type="button" className="group grid size-11 w-14 cursor-pointer place-items-center" onClick={() => setDoing({ what: "edit", control: c })} aria-label={`${c.value ? "Switch off" : "Switch on"}: ${c.label}`}><span aria-hidden className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${c.value ? "justify-end bg-green-mid group-hover:bg-green-dark" : "justify-start bg-edge group-hover:bg-text-3"}`}><span className="size-5 rounded-full bg-white shadow" /></span></button>
                  : <button type="button" className="btn" onClick={() => setDoing({ what: "edit", control: c })} aria-label={`Change: ${c.label}`}>Change</button>}
              </div>}
            </li>))}</ul>
        </Section>)}
        <Say>How projects are scored cannot be changed here. The weights are shown under Projects.</Say>
      </>)}</Show>
      {doing?.what === "edit" && <Edit control={doing.control} onClose={() => setDoing(null)} onDone={done} />}
      {doing?.what === "reset" && <Ask title={`Back to the server's value: ${doing.control.label}`} text={`It becomes: ${said(doing.control, doing.control.server_value)}`} action="Use it" onClose={() => setDoing(null)}
        onDo={async (reason) => { await change(`/controls/${doing.control.key}`, { value: null, version: doing.control.version, reason }); done(); }} />}
    </Page>
  );
}
