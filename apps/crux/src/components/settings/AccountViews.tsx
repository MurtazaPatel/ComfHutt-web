"use client";

import { Frame } from "@/components/ask/KeptViews";
import type { LanguageSwitchProps } from "@/components/ask/LanguageSwitch";
import type { AccountView } from "@/components/ask/views";
import { useWords } from "@/lib/ask/words";

export interface AccountViewsProps extends LanguageSwitchProps {
  view: AccountView;
  /** One older result, or null for the list. */
  reportId: string | null;
  /** The confirmed account. Read nothing for any other. */
  accountId: string;
  onReport: (id: string | null) => void;
  onSearch: (query: string) => void;
  onSaved: () => void;
  onForgetVisits: () => void;
}

/** A placeholder until branch ask/settings brings the two screens. */
export default function AccountViews({ view, onSaved }: AccountViewsProps) {
  const t = useWords();
  return (
    <Frame view={view}>
      {view === "reports" && (
        <>
          <p className="mt-2 max-w-[62ch] text-[14px] leading-6 text-crux-text-secondary">{t.mine.reportsLead}</p>
          <button type="button" onClick={onSaved} className="btn-crux btn-crux--outline mt-5">{t.mine.seeSaved}</button>
        </>
      )}
    </Frame>
  );
}
