"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { useApi, type Me } from "@/lib/api";
import { Say } from "./ui";

/** The screens, in the order of the menu. `needs` only hides: the server refuses by itself. */
export const SCREENS = [
  ["/", "Overview", "overview.read"], ["/behaviour", "Behaviour", "behaviour.read"], ["/chat", "Chat", "chat.read"], ["/projects", "Projects and engine", "projects.read"], ["/controls", "Controls", "controls.read"],
  ["/people", "People", "staff.manage"], ["/history", "History", "history.read"], ["/health", "Health", "health.read"], ["/support", "Support", "feedback.read"], ["/notes", "Notes and tasks", "notes.use"],
] as const;
const MeContext = createContext<Me | null>(null);
export const useMe = (): Me => useContext(MeContext)!;
export const useMay = () => { const { may } = useMe(); return (what: string) => may.includes(what); };

export default function Desk({ children }: { children: ReactNode }) {
  const me = useApi<Me>("/me"), path = usePathname(), [open, setOpen] = useState(false), { signOut } = useClerk();
  const leave = () => void signOut({ redirectUrl: "/signin" });
  if (!me.data) return (
    <main className="mx-auto max-w-[460px] px-4 py-20">
      {!me.error ? <p role="status" className="text-text-2">Loading</p>
        : me.error.gone ? <><h1 className="text-[24px] font-bold tracking-[-0.02em]">There is nothing here for this account</h1><p className="mt-2 text-text-2">Sign out and use another account, or sign in again if it has been a while.</p><button type="button" className="btn btn-main mt-5" onClick={leave}>Sign out</button></>
          : <><Say tone="problem">{me.error.message}</Say><button type="button" className="btn mt-4" onClick={me.reload}>Try again</button></>}
    </main>
  );
  const { email, role, may } = me.data, mine = SCREENS.filter(([, , needs]) => may.includes(needs)), here = SCREENS.find(([href]) => href === path);
  const menu = (
    <nav aria-label="Screens"><ul className="space-y-0.5">{mine.map(([href, name]) => <li key={href}><Link href={href} onClick={() => setOpen(false)} aria-current={href === path ? "page" : undefined}
      className={`flex min-h-11 items-center rounded-control px-3 text-[14px] ${href === path ? "bg-ink-line font-semibold text-ink-text" : "text-ink-muted hover:text-ink-text"}`}>{name}</Link></li>)}</ul></nav>
  );
  const who = <div className="border-t border-ink-line pt-3 text-[12px] text-ink-muted"><p className="[overflow-wrap:anywhere]">{email}</p><p className="capitalize">{role}</p><button type="button" onClick={leave} className="min-h-11 underline underline-offset-4">Sign out</button></div>;
  return (
    <MeContext value={me.data}>
      <div className="min-h-dvh md:grid md:grid-cols-[240px_1fr]">
        <aside className="bg-ink text-ink-text md:sticky md:top-0 md:h-dvh">
          <div className="flex items-center justify-between px-4 py-3 md:px-6 md:pt-7"><p className="text-[20px] font-extrabold tracking-[-0.02em]">CRUX <span className="text-[13px] font-medium tracking-normal text-ink-muted">staff</span></p>
            <button type="button" className="min-h-11 rounded-control border border-ink-line px-4 text-[14px] font-semibold md:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button></div>
          <div id="menu" className={`${open ? "block" : "hidden"} px-3 pb-4 md:flex md:h-[calc(100dvh-76px)] md:flex-col md:justify-between md:overflow-y-auto md:pt-3`}>{menu}<div className="mt-3 px-3">{who}</div></div>
        </aside>
        {/* Somebody without the first screen lands on their own first one. */}
        {here && !may.includes(here[2]) ? <main className="px-4 py-10 md:px-8"><Say>This screen is not open to your role. {mine[0] && <Link href={mine[0][0]} className="font-semibold underline underline-offset-4">Go to {mine[0][1]}</Link>}</Say></main> : <div className="min-w-0">{children}</div>}
      </div>
    </MeContext>
  );
}
