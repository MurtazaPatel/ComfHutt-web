"use client";

import { useState } from "react";
import { Nothing, Page, Say, Section, Show, Seg } from "@/components/ui";
import { useApi, useChange } from "@/lib/api";
import { atTime, who } from "@/lib/words";

interface Note { id: number; kind: "note" | "task"; text: string; author: string; created_at: string; done_by: string | null; done_at: string | null }
const KINDS = [["note", "Note"], ["task", "Task"]] as const;

export default function NotesPage() {
  const notes = useApi<{ notes: Note[] }>("/notes"), change = useChange();
  const [kind, setKind] = useState<Note["kind"]>("note"), [text, setText] = useState(""), [busy, setBusy] = useState<"add" | number | null>(null), [problem, setProblem] = useState<string | null>(null);
  const send = async (what: "add" | number, path: string, body: unknown, then?: () => void) => {
    setBusy(what); setProblem(null);
    try { await change(path, body); then?.(); notes.reload(); }
    catch (e) { setProblem((e as Error).message); }
    finally { setBusy(null); }
  };
  return (
    <Page title="Notes" lead="Do not write a buyer's name, address or phone here.">
      <Section title="Write">
        <form className="max-w-[560px] space-y-3" onSubmit={(e) => { e.preventDefault(); if (busy === null) void send("add", "/notes", { kind, text: text.trim() }, () => setText("")); }}>
          <Seg label="Kind" value={kind} options={KINDS} onChange={setKind} />
          <div><label htmlFor="text" className="mb-1 block text-[13px] font-semibold">Text, up to 500 characters</label>
            <textarea id="text" className="field" rows={3} maxLength={500} required value={text} onChange={(e) => setText(e.target.value)} /></div>
          <button type="submit" className="btn btn-main" disabled={busy !== null || text.trim() === ""}>{busy === "add" ? "One moment" : "Add"}</button>
        </form>
      </Section>
      {problem && <Say tone="problem">{problem}</Say>}
      <Show of={notes}>{(d) => (
        <Section title="List" note="The newest first." flush>
          {d.notes.length === 0 ? <Nothing>Nothing yet.</Nothing> : (
            <ul className="divide-y divide-line border-t border-line">{d.notes.map((n) => <li key={n.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-5 py-3.5">
              <div className="min-w-0 flex-1 basis-[260px]">
                <p className={`whitespace-pre-wrap break-words text-[14px] ${n.done_at ? "text-text-3 line-through" : ""}`}>{n.text}</p>
                <p className="mt-1 [overflow-wrap:anywhere] text-[12px] text-text-3">{n.kind === "task" ? "Task" : "Note"} by {who(n.author)}, {atTime(n.created_at)}{n.done_at && `. Done by ${n.done_by ? who(n.done_by) : "not known"}, ${atTime(n.done_at)}`}</p>
              </div>
              {n.kind === "task" && <label className="flex min-h-11 items-center gap-3 text-[14px]">
                <input type="checkbox" className="size-5 accent-green-mid" checked={n.done_at !== null} disabled={busy !== null} aria-label={`Done: ${n.text.slice(0, 80)}`} onChange={(e) => void send(n.id, `/notes/${n.id}/done`, { done: e.target.checked })} />Done</label>}
            </li>)}</ul>)}
        </Section>)}</Show>
    </Page>
  );
}
