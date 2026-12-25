"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { PanelLeft, SquarePen } from "lucide-react";
import { CHAT_HOME } from "@/config/ask";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";
import { LanguageButton, type LanguageSwitchProps } from "./LanguageSwitch";
import { plainClick, Wordmark } from "./Sidebar";

const ICON_BUTTON =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-crux-text-secondary transition-colors duration-150 hover:bg-crux-bg-secondary hover:text-crux-text-primary focus-visible:rounded-full motion-reduce:transition-none";

export interface ChatHeaderProps {
  /** On a computer, the sidebar already shows the name and "New check" while it is open. */
  sidebarOpen: boolean;
  onOpenSidebar: () => void;
  onOpenDrawer: () => void;
  onHome: () => void;
  onNewCheck: () => void;
  /** Off on the first screen, where a new check is all there is. */
  showNewCheck: boolean;
  /** Set for someone signed out. */
  signInHref: string | null;
  onSignIn: () => void;
  onLanguage: LanguageSwitchProps["onLanguage"];
  children?: ReactNode;
}

export function ChatHeader({ sidebarOpen, onOpenSidebar, onOpenDrawer, onHome, onNewCheck, showNewCheck, signInHref, onSignIn, onLanguage, children }: ChatHeaderProps) {
  const t = useWords();
  const intercept = (action: () => void) => (event: MouseEvent) => {
    if (!plainClick(event)) return;
    event.preventDefault();
    action();
  };

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-2 pl-2 pr-2 sm:px-4">
      <div className="flex min-w-0 items-center gap-1">
        <button type="button" onClick={onOpenDrawer} aria-label={t.menu.openMenu} aria-haspopup="dialog" className={cn(ICON_BUTTON, "lg:hidden")}><PanelLeft aria-hidden size={20} /></button>
        {!sidebarOpen && <button type="button" onClick={onOpenSidebar} aria-label={t.menu.openSidebar} title={t.menu.openSidebar} className={cn(ICON_BUTTON, "hidden lg:inline-flex")}><PanelLeft aria-hidden size={20} /></button>}
        <Link href={CHAT_HOME} onClick={intercept(onHome)} className={cn("flex min-h-11 items-center gap-2.5 text-crux-text-primary", sidebarOpen && "lg:hidden")}><Wordmark byline="hidden min-[380px]:flex" /></Link>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <LanguageButton onLanguage={onLanguage} className={cn("inline-flex", sidebarOpen && "lg:hidden")} />
        {children}
        {showNewCheck && (
          <Link href={CHAT_HOME} onClick={intercept(onNewCheck)} aria-label={t.menu.newCheck} title={t.menu.newCheck} className={cn(ICON_BUTTON, sidebarOpen && "lg:hidden")}>
            <SquarePen aria-hidden size={19} />
          </Link>
        )}
        {signInHref && (
          <Link href={signInHref} prefetch={false} onClick={onSignIn} className={cn("min-h-11 items-center px-3 text-[14px] font-medium text-crux-green-dark", "hidden sm:inline-flex", sidebarOpen && "lg:hidden")}>
            {t.common.signIn}
          </Link>
        )}
      </div>
    </header>
  );
}
