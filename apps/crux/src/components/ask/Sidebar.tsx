"use client";

import Link from "next/link";
import { useContext, useEffect, useState, type MouseEvent } from "react";
import { Bookmark, ChevronDown, Columns3, Compass, FileText, LandPlot, ListChecks, LogOut, PanelLeftClose, Settings, SquarePen, X } from "lucide-react";
import type { VisitProject } from "@/lib/ask/visit";
import type { ChatList as Chats, ChatRow } from "@/lib/ask/chats";
import type { KeptData } from "@/lib/ask/kept";
import { CHAT_HOME } from "@/config/ask";
import { useWords } from "@/lib/ask/words";
import type { Words } from "@/lib/ask/words/en";
import { cn } from "@/lib/utils";
import { useLeaving } from "./useLeaving";
import { ChatList } from "./ChatList";
import type { AskView, OwnView } from "./views";
import { LanguageSwitch, type LanguageSwitchProps } from "./LanguageSwitch";
import { OpenUsage } from "./UsageLink";
import { useDialog } from "./useDialog";
import type { useOutcomes } from "./useOutcomes";
import type { Kept, Viewer } from "./useKept";

const about = (t: Words) => [
  { href: "/", label: t.menu.links.home },
  { href: "/methodology", label: t.common.method },
  { href: "/disclaimer", label: t.menu.links.limits },
  { href: "/dispute", label: t.menu.links.dispute },
  { href: "/terms", label: t.menu.links.terms },
  { href: "/privacy", label: t.menu.links.privacy },
  { href: "/contact", label: t.menu.links.contact },
];

const ROW =
  "flex min-h-11 w-full touch-manipulation items-center gap-3 rounded-[var(--radius-control)] px-3 text-left text-[14px] text-crux-text-primary transition-colors duration-150 hover:bg-crux-green-tint active:bg-crux-green-tint aria-[current=page]:bg-crux-green-tint aria-[current=page]:font-medium motion-reduce:transition-none";
const ICON_BUTTON =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-crux-text-secondary transition-colors duration-150 hover:bg-crux-green-tint hover:text-crux-text-primary focus-visible:rounded-full motion-reduce:transition-none";

export interface SidebarProps {
  view: AskView;
  viewer: Viewer;
  visit: VisitProject[];
  kept: KeptData;
  /** Each project's result in the public list now. */
  outcomes: ReturnType<typeof useOutcomes>;
  /** The project on screen, marked in the list. */
  openId?: string;
  /** The chats in the account, once they are read. Null: no list is shown. */
  chats: Chats | null;
  openChatId: string | null;
  onChat: (id: string) => void;
  onChatOptions: (row: ChatRow) => void;
  onMoreChats: () => Promise<boolean>;
  signInHref: string;
  onNewCheck: () => void;
  onProject: (project: VisitProject) => void;
  onView: (view: OwnView) => void;
  /** Shows the first-time guide again. */
  onTour: () => void;
  /** Signing in from here is not about one project, so nothing is waiting to be finished. */
  onSignIn: () => void;
  /** Set only when someone is signed in. */
  /** Answers false when someone is asked first, because a change would be lost. */
  signOut: Kept["signOut"];
  onLanguage: LanguageSwitchProps["onLanguage"];
}

export function plainClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function Wordmark({ byline }: { byline?: string }) {
  return (
    // The hut stands on CRUX's line. The logo's letters end 27% above the hut's foot, so “by” is lifted to meet them.
    <span className="flex items-baseline gap-2.5">
      <span className="text-[20px] font-bold tracking-[-0.03em]">CRUX</span>
      <span className={cn("items-baseline gap-1.5", byline ?? "flex")}>
        <span className="relative -top-[3.5px] text-[11px] text-crux-text-secondary">by</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/comfhutt-logo.svg" alt="ComfHutt" width={64} height={13} className="h-[13px] w-auto opacity-60" />
      </span>
    </span>
  );
}

function SignOut({ signOut }: { signOut: NonNullable<Kept["signOut"]> }) {
  const { button, label } = useLeaving(signOut);
  return <button {...button} className={ROW}><LogOut aria-hidden size={18} className="shrink-0" /><span aria-live="polite">{label}</span></button>;
}

function SidebarContent({ view, viewer, visit, kept, outcomes, openId, chats, openChatId, onChat, onChatOptions, onMoreChats, signInHref, onNewCheck, onProject, onView, onTour, onSignIn, signOut, onLanguage, onHide, hideLabel, HideIcon }: SidebarProps & {
  onHide: () => void;
  hideLabel: string;
  HideIcon: typeof X;
}) {
  const t = useWords();
  const [links, setLinks] = useState(false);
  const newCheck = (event: MouseEvent) => {
    if (!plainClick(event)) return;
    event.preventDefault();
    onNewCheck();
  };
  const lists = [
    { view: "saved" as const, label: t.menu.saved, Icon: Bookmark, count: kept.projects.length },
    { view: "compare" as const, label: t.menu.compare, Icon: Columns3, count: 0 },
    { view: "checklist" as const, label: t.menu.checklist, Icon: ListChecks, count: Object.keys(kept.checklists).length },
    { view: "reports" as const, label: t.mine.reports, Icon: FileText, count: 0 },
    { view: "settings" as const, label: t.mine.settings, Icon: Settings, count: 0 },
  ];

  return (
    <div className="flex h-full w-full flex-col bg-crux-bg-primary">
      <div className="flex h-14 shrink-0 items-center justify-between pl-5 pr-2">
        <Link href={CHAT_HOME} onClick={newCheck} className="flex min-h-11 items-center gap-2.5 text-crux-text-primary"><Wordmark /></Link>
        <button type="button" onClick={onHide} aria-label={hideLabel} title={hideLabel} className={ICON_BUTTON}><HideIcon aria-hidden size={19} /></button>
      </div>

      {/* On a short screen the lists would be left a few lines high, so all of it scrolls together. */}
      <nav aria-label={t.menu.yourChecks} className="flex min-h-0 flex-1 flex-col px-2 pt-2 [@media(max-height:760px)]:overflow-y-auto">
        <Link href={CHAT_HOME} onClick={newCheck} className={cn(ROW, "font-medium")}><SquarePen aria-hidden size={18} />{t.menu.newCheck}</Link>
        <div className="mt-5 min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3 [@media(max-height:760px)]:flex-none [@media(max-height:760px)]:overflow-visible">
          <h2 className="px-3 text-[12px] font-medium leading-5 text-crux-text-secondary">{t.menu.thisVisit}</h2>
          {visit.length === 0
            ? <p className="mt-1 px-3 text-[13px] leading-5 text-crux-text-secondary">{t.menu.visitEmpty}</p>
            : (
              <ul className="mt-1">
                {visit.map((project) => (
                  <li key={project.id}>
                    <button type="button" onClick={() => onProject(project)} aria-current={view === "chat" && project.id === openId ? "page" : undefined} className={ROW}>
                      <span className="min-w-0 flex-1 truncate" title={project.name}>{project.name}</span>
                      <span className="shrink-0 text-[12px] text-crux-text-secondary">{outcomes?.get(project.id)?.short ?? project.outcome}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          {chats && <ChatList list={chats} openId={openChatId} rowClassName={ROW} onOpen={onChat} onOptions={onChatOptions} onMore={onMoreChats} />}
        </div>

        <div className="shrink-0 border-t border-crux-line py-2">
          {useContext(OpenUsage) && (
            <button type="button" onClick={() => onView("usage")} aria-current={view === "usage" ? "page" : undefined} className={ROW}><LandPlot aria-hidden size={18} className="shrink-0" /><span className="flex-1">{t.usage.title}</span></button>
          )}
          <button type="button" onClick={onTour} className={ROW}><Compass aria-hidden size={18} className="shrink-0" /><span className="flex-1">{t.tour.replay}</span></button>
        </div>

        {/* One height for both, so the list above never moves when the sign-in check finishes. */}
        <div className="flex min-h-[169px] shrink-0 flex-col justify-end border-t border-crux-line py-2">
          {viewer === "in" && lists.map(({ view: target, label, Icon, count }) => (
            <button key={target} type="button" onClick={() => onView(target)} aria-current={view === target ? "page" : undefined} className={ROW}>
              <Icon aria-hidden size={18} className="shrink-0" />
              <span className="flex-1">{label}</span>
              {count > 0 && <span className="text-[12px] text-crux-text-secondary">{count}</span>}
            </button>
          ))}
          {signOut && <SignOut signOut={signOut} />}
          {viewer === "out" && (
            <div className="ask-in px-3 pb-2 pt-1">
              <p className="text-[13px] leading-5 text-crux-text-secondary">{t.menu.signInWhy}</p>
              <Link href={signInHref} prefetch={false} onClick={onSignIn} className="btn-crux btn-crux--outline mt-3 w-full">{t.common.signIn}</Link>
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-crux-line px-1 py-2"><LanguageSwitch onLanguage={onLanguage} /></div>

        <div className="shrink-0 border-t border-crux-line py-2">
          <button type="button" aria-expanded={links} onClick={() => setLinks((open) => !open)} className={cn(ROW, "text-crux-text-secondary")}>
            <span className="flex-1">{t.menu.about}</span>
            <ChevronDown aria-hidden size={16} className={cn("transition-transform duration-200 motion-reduce:transition-none", !links && "rotate-180")} />
          </button>
          {links && (
            <ul className="ask-in max-h-[40svh] overflow-y-auto">
              {about(t).map((link) => <li key={link.href}><Link href={link.href} className={cn(ROW, "text-crux-text-secondary")}><span>{link.label}{t.language.onlyEnglish && <span className="ml-1.5 text-[12px]">{t.language.onlyEnglish}</span>}</span></Link></li>)}
            </ul>
          )}
        </div>
      </nav>
    </div>
  );
}

/** Beside the chat on a computer. It opens by default and folds away completely. */
export function DockedSidebar({ open, onHide, ...props }: SidebarProps & { open: boolean; onHide: () => void }) {
  const t = useWords();
  return (
    <aside
      aria-label={t.menu.sidebar}
      inert={!open}
      className={cn(
        "hidden shrink-0 overflow-hidden transition-[width] duration-200 ease-[var(--ease-crux)] motion-reduce:transition-none lg:block",
        open ? "w-[264px]" : "w-0",
      )}
    >
      <div className="h-full w-[264px] border-r border-crux-line">
        <SidebarContent {...props} onHide={onHide} hideLabel={t.menu.closeSidebar} HideIcon={PanelLeftClose} />
      </div>
    </aside>
  );
}

/** Over the chat on a phone or tablet, closed until asked for. */
export function SidebarDrawer({ open, onClose, ...props }: SidebarProps & { open: boolean; onClose: () => void }) {
  const t = useWords();
  const dialog = useDialog(open, onClose);

  // Widening the window past the drawer's size must not leave the page behind it inert.
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const onChange = () => { if (wide.matches) onClose(); };
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, [open, onClose]);

  const after = <Args extends unknown[]>(action: (...args: Args) => void) => (...args: Args) => {
    dialog.ref.current?.close();
    action(...args);
  };

  return (
    <dialog {...dialog} aria-label={t.menu.menu} className="ask-drawer">
      {open && (
        <SidebarContent
          {...props}
          onNewCheck={after(props.onNewCheck)}
          onProject={after(props.onProject)}
          onView={after(props.onView)}
          onTour={after(props.onTour)}
          onChat={after(props.onChat)}
          onChatOptions={after(props.onChatOptions)}
          onHide={() => dialog.ref.current?.close()}
          hideLabel={t.menu.closeMenu}
          HideIcon={X}
        />
      )}
    </dialog>
  );
}
