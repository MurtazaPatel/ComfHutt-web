"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LanguageSwitchProps } from "@/components/ask/LanguageSwitch";
import type { Kept } from "@/components/ask/useKept";
import type { AccountView } from "@/components/ask/views";
import type { ChatList, ChatStore } from "@/lib/ask/chats";
import { ReportsView } from "@/components/reports/ReportsView";
import { readOlder, readPerson } from "@/lib/ask/account";
import { getFg1DataProvider } from "@/lib/fg1/provider";
import type { PublicIndexRow } from "@/lib/fg1/types";
import { SettingsView } from "./SettingsView";
import { useRead } from "./useRead";

export interface AccountViewsProps extends LanguageSwitchProps {
  view: AccountView;
  /** One older result, or null for the list. */
  reportId: string | null;
  /** The confirmed account. Read nothing for any other. */
  accountId: string;
  signOut: Kept["signOut"];
  chats: ChatStore | null;
  chatList: ChatList;
  onChatsRemoved: () => void;
  onReport: (id: string | null) => void;
  onSearch: (query: string) => void;
  onSaved: () => void;
  onCheck: () => void;
  onForgetVisits: () => void;
}

const NO_ROWS: PublicIndexRow[] = [];

/**
 * The two screens that read the account itself. AskChat makes a new one for every account, so what was read for one
 * person is gone before another is shown.
 */
export default function AccountViews({ view, reportId, accountId, signOut, chats, chatList, onChatsRemoved, onReport, onSearch, onSaved, onCheck, onForgetVisits, onLanguage }: AccountViewsProps) {
  const person = useRead(useCallback((signal) => readPerson(accountId, signal), [accountId]), view === "settings");
  const older = useRead(useCallback((signal) => readOlder(accountId, signal), [accountId]), view === "reports");
  const [rows, setRows] = useState(NO_ROWS);
  const screen = useRef<HTMLDivElement>(null);
  const shown = useRef({ view, reportId });

  // Only to offer a look at today's grade. Without the list there is simply no such button.
  useEffect(() => {
    if (view !== "reports") return;
    let gone = false;
    getFg1DataProvider().getIndex().then(({ data, offline }) => { if (!gone && !offline) setRows(data.rows); }).catch(() => {});
    return () => { gone = true; };
  }, [view]);

  // AskChat moves to the title when the screen changes. Between the list and one result, the keyboard follows here.
  useEffect(() => {
    const before = shown.current;
    shown.current = { view, reportId };
    if (before.view !== view || before.reportId === reportId) return;
    const row = before.reportId && [...screen.current?.querySelectorAll<HTMLElement>("[data-result]") ?? []].find((item) => item.dataset.result === before.reportId);
    (row || screen.current?.querySelector<HTMLElement>(reportId ? "[data-result-title]" : "[data-view-title]"))?.focus();
  }, [view, reportId]);

  return (
    <div ref={screen} className="h-full min-h-0">
      {view === "settings"
        ? <SettingsView accountId={accountId} person={person.state} onRetry={person.retry} signOut={signOut} chats={chats} chatList={chatList} onChatsRemoved={onChatsRemoved} onForgetVisits={onForgetVisits} onLanguage={onLanguage} />
        : <ReportsView older={older.state} onRetry={older.retry} reportId={reportId} rows={rows} onReport={onReport} onSearch={onSearch} onSaved={onSaved} onCheck={onCheck} />}
    </div>
  );
}
