"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { ExternalLink, LogOut } from "lucide-react";
import { Frame, Retry } from "@/components/ask/KeptViews";
import { LanguageSwitch, type LanguageSwitchProps } from "@/components/ask/LanguageSwitch";
import type { Kept } from "@/components/ask/useKept";
import { CHAT_HOME } from "@/config/ask";
import { accountPage, type Person } from "@/lib/ask/account";
import { useWords } from "@/lib/ask/words";
import type { Reading } from "./useRead";

const LINK = "inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-crux-green-dark underline-offset-4 hover:underline";

function Part({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="border-t border-crux-line py-6">
      <h2 id={id} className="text-[16px] font-semibold leading-6 text-crux-text-primary">{title}</h2>
      {children}
    </section>
  );
}

/** Name and email. The lines have their height before the words arrive, so nothing below them moves. */
function Details({ person }: { person: Person | null }) {
  const t = useWords();
  const lines = [{ label: t.mine.name, value: person?.name }, { label: t.mine.email, value: person?.email }];
  return (
    <dl className="mt-3 space-y-3">
      {lines.map(({ label, value }) => (
        <div key={label} className="sm:flex sm:gap-4">
          <dt className="text-[14px] leading-6 text-crux-text-secondary sm:w-28 sm:shrink-0">{label}</dt>
          <dd className="min-h-6 min-w-0 break-words text-[15px] leading-6 text-crux-text-primary">
            {person ? value ?? t.common.notAvailable : <span aria-hidden className="ask-wait mt-1 block h-4 w-44 max-w-full rounded-full bg-crux-bg-secondary" />}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function SignOutButton({ signOut }: { signOut: NonNullable<Kept["signOut"]> }) {
  const t = useWords();
  const [state, setState] = useState<"ready" | "leaving" | "failed">("ready");
  return (
    <button
      type="button"
      disabled={state === "leaving"}
      onClick={() => {
        setState("leaving");
        void signOut({ redirectUrl: CHAT_HOME }).catch(() => setState("failed"));
      }}
      className="btn-crux btn-crux--outline"
    >
      <LogOut aria-hidden size={16} /><span aria-live="polite">{state === "leaving" ? t.menu.signingOut : state === "failed" ? t.menu.signOutFailed : t.menu.signOut}</span>
    </button>
  );
}

export function SettingsView({ person, onRetry, signOut, onForgetVisits, onLanguage }: LanguageSwitchProps & {
  person: Reading<Person>;
  onRetry: () => void;
  signOut: Kept["signOut"];
  onForgetVisits: () => void;
}) {
  const t = useWords();
  // The sign-in service is running by the time an account is confirmed, and this is only ever drawn after that.
  const [manage] = useState(accountPage);
  const onlyEnglish = t.language.onlyEnglish && <span className="font-normal text-crux-text-secondary">{t.language.onlyEnglish}</span>;
  return (
    <Frame view="settings">
      <div className="mt-6 border-b border-crux-line">
        <Part title={t.mine.account}>
          <p role="status" className="sr-only">{person.status === "loading" ? t.mine.accountLoading : ""}</p>
          {person.status === "failed"
            ? <div role="alert" className="mt-3 text-[15px] leading-6 text-crux-text-primary"><p>{t.mine.accountFailed}</p><Retry onClick={onRetry} /></div>
            : <Details person={person.status === "ready" ? person.value : null} />}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            {signOut && <SignOutButton signOut={signOut} />}
            {manage && <a href={manage} className={LINK}>{t.mine.manage}<ExternalLink aria-hidden size={15} /></a>}
          </div>
        </Part>
        <Part title={t.language.choose}>
          <div className="mt-3 max-w-[320px]"><LanguageSwitch onLanguage={onLanguage} /></div>
        </Part>
        <Part title={t.mine.keeps}>
          <p className="mt-2 max-w-[62ch] text-[14px] leading-6 text-crux-text-secondary">{t.mine.keepsBody} {t.mine.eraseBody}</p>
          <div className="mt-2 flex flex-wrap gap-x-6">
            <Link href="/privacy" className={LINK}>{t.menu.links.privacy}{onlyEnglish}</Link>
            <Link href="/contact" className={LINK}>{t.menu.links.contact}{onlyEnglish}</Link>
          </div>
          <button type="button" onClick={onForgetVisits} className={LINK}>{t.mine.forgetVisits}</button>
        </Part>
      </div>
    </Frame>
  );
}
