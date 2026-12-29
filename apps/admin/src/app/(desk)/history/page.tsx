"use client";

import { Nothing, Page, Say, Section, Show } from "@/components/ui";
import { useOlder } from "@/lib/older";
import { atTime, capital, who } from "@/lib/words";

interface Line { id: number; at: string; who: string; role: string; action: string; target: string | null; before: unknown; after: unknown; reason: string | null }

const ACTIONS: Record<string, string> = {
  "setting.change": "Changed a setting", "staff.seed": "Added a founder", "staff.add": "Added a person", "staff.change": "Changed a person's access", "staff.remove": "Removed a person",
  "project.hide": "Hid a project", "project.restore": "Brought a project back", "project.regrade_wish": "Asked for a new grade", "run.pin": "Chose the run the public sees", "run.unpin": "Went back to the newest run",
  "person.look": "Looked up an account", "numbers.export": "Exported numbers",
};
/** A stored value in words. Nothing stored for a setting means the server's own value. */
function said(v: unknown, setting: boolean): string {
  if (v === null || v === undefined) return setting ? "server value" : "none";
  if (typeof v === "boolean") return v ? "on" : "off";
  if (typeof v === "object") return Object.entries(v).map(([k, x]) => `${k.replaceAll("_", " ")}: ${x === "" ? "empty" : said(x, false)}`).join(", ");
  return typeof v === "string" && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) ? atTime(v) : String(v);
}
function changed(l: Line): string {
  const setting = l.action === "setting.change", none = (v: unknown) => v === null || v === undefined;
  if (!setting && none(l.before)) return none(l.after) ? "No value changed" : said(l.after, false);
  return `${said(l.before, setting)} → ${said(l.after, setting)}`;
}

export default function HistoryPage() {
  const history = useOlder<Line>("/history", "lines", 50);
  return (
    <Page title="History" lead="Lines can never be changed or removed.">
      <Show of={history.first}>{() => (
        <Section title="Changes and looks" flush>
          {history.rows.length === 0 ? <Nothing>Nothing yet.</Nothing> : (
            <table className="table min-w-[860px]">
              <thead><tr><th scope="col">Time</th><th scope="col">Who</th><th scope="col">What</th><th scope="col">On what</th><th scope="col">Before → after</th><th scope="col">Why</th></tr></thead>
              <tbody>{history.rows.map((l) => <tr key={l.id}>
                <td className="whitespace-nowrap">{atTime(l.at)}</td>
                <td><p className="font-medium" title={l.who}>{who(l.who)}</p><p className="text-[12px] text-text-3">{capital(l.role)}</p></td>
                <td>{ACTIONS[l.action] ?? l.action}</td>
                <td className="min-w-[150px] max-w-[200px] [overflow-wrap:anywhere]" title={l.target ?? undefined}>{l.target ? who(l.target) : "Nothing named"}</td>
                <td className="max-w-[260px] break-words">{changed(l)}</td>
                <td className="max-w-[260px] break-words">{l.reason ?? "Not given"}</td>
              </tr>)}</tbody>
            </table>)}
        </Section>)}</Show>
      {history.problem && <Say tone="problem">{history.problem}</Say>}
      {history.hasOlder && <button type="button" className="btn" disabled={history.busy} onClick={() => void history.older()}>{history.busy ? "One moment" : "Older"}</button>}
    </Page>
  );
}
