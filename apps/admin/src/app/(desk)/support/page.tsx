"use client";

import { useState } from "react";
import { useMay } from "@/components/Desk";
import { Nothing, Page, Say, Section, Show } from "@/components/ui";
import { useChange } from "@/lib/api";
import { useOlder } from "@/lib/older";
import { atTime, capital, count } from "@/lib/words";

interface Person { account: string; since: string; plan: string | null; setup_done: boolean | null; saved_projects: number; checklists: number; saved_chats: number; last_chat: string | null; saves_chats: boolean }
interface Feedback { id: number; page: string; project_id: string | null; reaction: string; text: string | null; has_email: boolean; created_at: string }

const yes = (v: boolean | null) => (v === null ? "Not known" : v ? "Yes" : "No");

function Lookup() {
  const change = useChange();
  const [email, setEmail] = useState(""), [reason, setReason] = useState(""), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null);
  const [found, setFound] = useState<{ person: Person | null } | null>(null);
  const look = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setProblem(null); setFound(null);
    try { setFound(await change<{ person: Person | null }>("/person", { email: email.trim(), reason: reason.trim() })); }
    catch (error) { setProblem((error as Error).message); }
    finally { setBusy(false); }
  };
  const p = found?.person;
  const rows: [string, string][] = p ? [
    ["Account number", p.account], ["Account made", atTime(p.since)], ["Plan", p.plan ? capital(p.plan) : "Not known"], ["Setup finished", yes(p.setup_done)], ["Saved projects", count(p.saved_projects)],
    ["Checklists", count(p.checklists)], ["Saved chats", count(p.saved_chats)], ["Last chat", p.last_chat ? atTime(p.last_chat) : "Never"], ["Keeps chats", yes(p.saves_chats)],
  ] : [];
  return (
    <Section title="Look up one account" note="Each look is written in the history. Chats and saved projects are not shown: that needs the person's permission first.">
      <form onSubmit={look} className="max-w-[460px] space-y-3">
        <div><label htmlFor="email" className="mb-1 block text-[13px] font-semibold">Full email address</label>
          <input id="email" type="email" required maxLength={254} autoComplete="off" readOnly={busy} className="field" value={email} onChange={(e) => { setEmail(e.target.value); setFound(null); setProblem(null); }} /></div>
        <div><label htmlFor="why" className="mb-1 block text-[13px] font-semibold">Why you look</label>
          <input id="why" required minLength={5} maxLength={300} className="field" value={reason} onChange={(e) => setReason(e.target.value)} />
          <p className="mt-1 text-[12px] text-text-3">Kept in the history for good. Do not write a name, address or phone here.</p></div>
        <button type="submit" className="btn btn-main" disabled={busy || reason.trim().length < 5}>{busy ? "One moment" : "Look up"}</button>
      </form>
      {problem && <div className="mt-4"><Say tone="problem">{problem}</Say></div>}
      <div aria-live="polite">
        {found && !p && <p className="mt-4 text-[14px]">No account with this address.</p>}
        {p && <div className="mt-4 overflow-x-auto"><table className="table"><tbody>{rows.map(([name, value]) => <tr key={name}><th scope="row">{name}</th><td className="break-all">{value}</td></tr>)}</tbody></table></div>}
      </div>
    </Section>
  );
}

function FeedbackList() {
  const feedback = useOlder<Feedback>("/feedback", "feedback", 50);
  return (<>
    <Show of={feedback.first}>{() => (
      <Section title="Feedback" note="What people wrote in the feedback box. Their address is not shown." flush>
        {feedback.rows.length === 0 ? <Nothing>No feedback yet.</Nothing> : (
          <table className="table min-w-[760px]">
            <thead><tr><th scope="col">Time</th><th scope="col">Reaction</th><th scope="col">Page</th><th scope="col">Project</th><th scope="col">Text</th><th scope="col">Left an address</th></tr></thead>
            <tbody>{feedback.rows.map((f) => <tr key={f.id}>
              <td className="whitespace-nowrap">{atTime(f.created_at)}</td>
              <td>{capital(f.reaction)}</td>
              <td className="min-w-[90px] max-w-[180px] [overflow-wrap:anywhere]">{f.page}</td>
              <td className="num">{f.project_id ?? "None"}</td>
              <td className="min-w-[220px] max-w-[360px] whitespace-pre-wrap break-words">{f.text || "No text"}</td>
              <td>{yes(f.has_email)}</td>
            </tr>)}</tbody>
          </table>)}
      </Section>)}</Show>
    {feedback.problem && <Say tone="problem">{feedback.problem}</Say>}
    {feedback.hasOlder && <button type="button" className="btn" disabled={feedback.busy} onClick={() => void feedback.older()}>{feedback.busy ? "One moment" : "Older"}</button>}
  </>);
}

export default function SupportPage() {
  const may = useMay();
  return (
    <Page title="Support" lead="Help for people who write to us.">
      {may("person.read") && <Lookup />}
      {may("feedback.read") && <FeedbackList />}
    </Page>
  );
}
