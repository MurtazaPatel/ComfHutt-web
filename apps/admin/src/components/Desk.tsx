"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { useApi, type Me } from "@/lib/api";
import { Say } from "./ui";

/** The screens, in the order of the menu. `needs` only hides: the server refuses by itself. */
export const SCREENS = [
  ["/", "Overview", "overview.read"], ["/brief", "Brief", "money.read"], ["/summary", "Investor summary", "overview.read"], ["/behaviour", "Behaviour", "behaviour.read"], ["/visits", "Visits", "behaviour.read"], ["/chat", "Chat", "chat.read"],
  ["/projects", "Projects", "projects.read"], ["/controls", "Controls", "controls.read"], ["/health", "Health", "health.read"],
  ["/support", "Support", "feedback.read"], ["/notes", "Notes", "notes.use"], ["/people", "People", "staff.manage"], ["/history", "History", "history.read"],
] as const;
type Href = (typeof SCREENS)[number][0];
const GROUPS: [string, Href[]][] = [["Numbers", ["/", "/brief", "/summary", "/behaviour", "/visits", "/chat"]], ["Run CRUX", ["/projects", "/controls", "/health"]], ["Team", ["/support", "/notes", "/people", "/history"]]];
const ICONS: Record<Href, string> = {
  "/": "M3 12l9-8 9 8v8H3z", "/summary": "M4 20V10M10 20V4M16 20v-7M22 20H2", "/behaviour": "M4 4l7 16 2-7 7-2z", "/brief": "M5 4h14v16H5zM8.5 9h7M8.5 13h4", "/visits": "M6 5v14M6 5a1.5 1.5 0 100-.1M6 12h6a3 3 0 013 3v1M15 19a1.5 1.5 0 100-.1", "/chat": "M4 5h16v11H9l-5 4z",
  "/projects": "M5 21V4h9v17M14 9h5v12M8 8h3M8 12h3M8 16h3", "/controls": "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4", "/health": "M3 12h4l3-7 4 14 3-7h4",
  "/support": "M12 3a9 9 0 100 18 9 9 0 000-18zM9.5 9.5a2.5 2.5 0 115 .2c0 1.8-2.5 2-2.5 3.8M12 17v.1", "/notes": "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3",
  "/people": "M8 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c0-4 3-6 6-6s6 2 6 6M17 11a3 3 0 100-5M17 14c3 0 5 2 5 6", "/history": "M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z",
};
const MeContext = createContext<Me | null>(null);
export const useMe = (): Me => useContext(MeContext)!;
export const useMay = () => { const { may } = useMe(); return (what: string) => may.includes(what); };

export default function Desk({ children }: { children: ReactNode }) {
  const me = useApi<Me>("/me"), path = usePathname(), [open, setOpen] = useState(false), { signOut } = useClerk();
  const leave = () => void signOut({ redirectUrl: "/signin" });
  if (!me.data) return (
    <main className="glow grid min-h-dvh place-items-center px-4 py-10"><div className="w-full max-w-[420px]">
      {!me.error ? <p role="status" className="text-text-2">Loading</p>
        : me.error.gone ? <><h1 className="text-[26px] font-bold leading-tight tracking-[-0.03em]">There is nothing here for this account</h1><p className="mt-2 text-text-2">Sign out and use another account, or sign in again if it has been a while.</p><button type="button" className="btn btn-main mt-5" onClick={leave}>Sign out</button></>
          : <><Say tone="problem">{me.error.message}</Say><button type="button" className="btn mt-4" onClick={me.reload}>Try again</button></>}
    </div></main>
  );
  const { email, role, may } = me.data, mine = SCREENS.filter(([, , needs]) => may.includes(needs)), here = SCREENS.find(([href]) => href === path);
  const menu = (
    <nav aria-label="Screens">{GROUPS.map(([group, hrefs]) => {
      const own = mine.filter(([href]) => hrefs.includes(href));
      return own.length > 0 && <div key={group}><p className="px-2.5 pb-1 pt-4 text-[12px] font-medium text-text-3">{group}</p><ul className="space-y-px">{own.map(([href, name]) => <li key={href}><Link href={href} onClick={() => setOpen(false)} aria-current={href === path ? "page" : undefined}
        className={`flex min-h-11 items-center gap-2.5 rounded-control px-2.5 text-[14px] md:min-h-9 ${href === path ? "bg-tint font-semibold text-tint-ink" : "font-medium text-text-2 hover:bg-soft hover:text-text"}`}>
        <svg aria-hidden viewBox="0 0 24 24" className="size-[17px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[href]} /></svg>{name}</Link></li>)}</ul></div>;
    })}</nav>
  );
  const who = <div className="flex items-center gap-2.5 text-[13px]"><span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-tint text-[11px] font-semibold uppercase text-tint-ink">{email.split("@")[0].split(/[._-]/).map((w) => w[0]).join("").slice(0, 2)}</span>
    <div className="min-w-0 flex-1"><p className="truncate font-semibold" title={email}>{email.split("@")[0]}</p><p className="capitalize text-text-3">{role}</p></div>
    <button type="button" onClick={leave} className="min-h-11 shrink-0 cursor-pointer rounded-control px-2 text-text-2 hover:text-text hover:underline hover:underline-offset-4">Sign out</button></div>;
  return (
    <MeContext value={me.data}>
      <div className="min-h-dvh md:grid md:grid-cols-[232px_1fr]">
        <aside className="border-b border-line bg-side md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:border-b-0 md:border-r">
          <div className="flex items-center justify-between px-4 py-2.5 md:px-6 md:pb-1 md:pt-6"><p className="text-[19px] font-extrabold tracking-[-0.03em]">CRUX <span className="text-[12px] font-medium tracking-normal text-text-3">staff</span></p>
            <button type="button" className="btn md:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button></div>
          <div id="menu" className={`${open ? "block" : "hidden"} px-3.5 pb-3 md:flex md:min-h-0 md:flex-1 md:flex-col md:justify-between md:overflow-y-auto`}>{menu}<div className="mt-4 border-t border-line px-2 pt-3">{who}</div></div>
        </aside>
        {/* Somebody without the first screen lands on their own first one. */}
        {here && !may.includes(here[2]) ? <main className="px-4 py-8 md:px-9"><Say>This screen is not open to your role. {mine[0] && <Link href={mine[0][0]} className="font-semibold underline underline-offset-4">Go to {mine[0][1]}</Link>}</Say></main> : <div className="min-w-0">{children}</div>}
      </div>
    </MeContext>
  );
}
