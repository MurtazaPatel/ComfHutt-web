"use client";

import { useState } from "react";
import { useMe } from "@/components/Desk";
import { Ask, Page, Section, Show } from "@/components/ui";
import { useApi, useChange, type Role } from "@/lib/api";
import { MEANS } from "@/lib/permissions";
import { atTime, capital, onDay } from "@/lib/words";

interface Person { email: string; role: Role; active: boolean; added_by: string; created_at: string; last_seen_at: string | null }
interface Answer { staff: Person[]; roles: { role: Role; may: string[] }[]; permissions: string[] }
type Doing = { kind: "add" } | { kind: "role" | "remove" | "return"; person: Person } | null;

export default function PeoplePage() {
  const answer = useApi<Answer>("/staff"), change = useChange(), me = useMe();
  const [doing, setDoing] = useState<Doing>(null), [name, setName] = useState(""), [role, setRole] = useState<Role>("intern");
  const start = (next: Exclude<Doing, null>) => { setRole(next.kind === "add" ? "intern" : next.person.role); setName(""); setDoing(next); };
  const save = async (email: string, to: Role, active: boolean, reason: string) => { await change("/staff", { email, role: to, active, reason }); answer.reload(); };
  const pick = (roles: Answer["roles"]) => <div><label htmlFor="role" className="mb-1 block text-[13px] font-semibold">Role</label><select id="role" className="field" value={role} onChange={(e) => setRole(e.target.value as Role)}>{roles.map((r) => <option key={r.role} value={r.role}>{capital(r.role)}</option>)}</select></div>;
  return (
    <Page title="People" lead="Who may open this site. A person also needs an account with this address, confirmed." tools={<button type="button" className="btn btn-main" onClick={() => start({ kind: "add" })} disabled={!answer.data}>Add a person</button>}>
      <Show of={answer}>{({ staff, roles, permissions }) => (<>
        <Section title="Staff" flush><table className="table"><thead><tr><th scope="col">Address</th><th scope="col">Role</th><th scope="col">Last here</th><th scope="col">Added</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{staff.map((p) => <tr key={p.email} className={p.active ? "" : "text-text-3"}>
            <td className="font-medium">{p.email}{p.email === me.email && <span className="font-normal text-text-2"> (you)</span>}</td><td>{p.active ? capital(p.role) : `Removed (was ${p.role})`}</td><td className="whitespace-nowrap">{atTime(p.last_seen_at)}</td><td className="whitespace-nowrap">{onDay(p.created_at)} by {p.added_by}</td>
            <td><div className="flex justify-end gap-2">{p.active ? <><button type="button" className="btn" onClick={() => start({ kind: "role", person: p })} aria-label={`Change the role of ${p.email}`}>Role</button><button type="button" className="btn btn-danger" onClick={() => start({ kind: "remove", person: p })} aria-label={`Remove ${p.email}`}>Remove</button></>
              : <button type="button" className="btn" onClick={() => start({ kind: "return", person: p })} aria-label={`Let ${p.email} in again`}>Let in again</button>}</div></td></tr>)}</tbody></table></Section>
        <Section title="What each role may do" note="Fixed in the code and checked by the server at every request." flush><table className="table"><thead><tr><th scope="col">May</th>{roles.map((r) => <th scope="col" key={r.role}>{capital(r.role)}</th>)}</tr></thead>
          <tbody>{permissions.map((p) => <tr key={p}><th scope="row" className="min-w-[220px]">{MEANS[p] ?? p}</th>{roles.map((r) => <td key={r.role} className={r.may.includes(p) ? "font-semibold text-green-dark" : "text-text-3"}>{r.may.includes(p) ? "Yes" : "No"}</td>)}</tr>)}</tbody></table></Section>
        {doing?.kind === "add" && <Ask title="Add a person" text="They can enter at once after signing in with this address." action="Add" ready={/^[a-z0-9._+-]+$/i.test(name)} onClose={() => setDoing(null)} onDo={(reason) => save(`${name.toLowerCase()}@comfhutt.com`, role, true, reason)}>
          <div><label htmlFor="name" className="mb-1 block text-[13px] font-semibold">Work address</label><div className="flex items-center gap-2"><input id="name" className="field" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={100} value={name} onChange={(e) => setName(e.target.value.trim())} /><span className="text-[14px] text-text-2">@comfhutt.com</span></div></div>{pick(roles)}</Ask>}
        {(doing?.kind === "role" || doing?.kind === "return") && <Ask title={doing.kind === "role" ? "Change the role" : "Let in again"} text={doing.person.email} action="Save" ready={doing.kind === "return" || role !== doing.person.role} onClose={() => setDoing(null)} onDo={(reason) => save(doing.person.email, role, true, reason)}>{pick(roles)}</Ask>}
        {doing?.kind === "remove" && <Ask title="Remove this person" text={`${doing.person.email} cannot open anything here from the next click on.`} action="Remove" danger onClose={() => setDoing(null)} onDo={(reason) => save(doing.person.email, doing.person.role, false, reason)} />}
      </>)}</Show>
    </Page>
  );
}
