"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink, LogOut } from "lucide-react";
import { Frame, Retry } from "@/components/ask/KeptViews";
import { LanguageSwitch, type LanguageSwitchProps } from "@/components/ask/LanguageSwitch";
import { DeleteQuestion } from "@/components/ask/ChatList";
import { useDialog } from "@/components/ask/useDialog";
import { useLeaving } from "@/components/ask/useLeaving";
import type { Kept } from "@/components/ask/useKept";
import { accountPage, type Person } from "@/lib/ask/account";
import type { ChatList, ChatStore } from "@/lib/ask/chats";
import { useWords } from "@/lib/ask/words";
import { AboutPart } from "./AboutPart";
import { LINK, Part, Switch } from "./parts";
import type { Reading } from "./useRead";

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
  const { button, label } = useLeaving(signOut);
  return <button {...button} className="btn-crux btn-crux--outline"><LogOut aria-hidden size={16} /><span aria-live="polite">{label}</span></button>;
}

/** Whether chats are saved, and a way to delete them all. Shown only once the account has said how it stands. */
function Chats({ store, list, onRemoved }: { store: ChatStore; list: ChatList; onRemoved: () => void }) {
  const t = useWords();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const [asking, setAsking] = useState(false);
  const dialog = useDialog(asking, () => setAsking(false));
  const on = list.saving === true;
  return (
    <Part title={t.chats.title}>
      <Switch label={t.chats.setting} on={on} busy={state === "busy"} onChange={(saving) => { setState("busy"); void store.setSaving(saving).then((ok) => setState(ok ? "idle" : "failed")); }}>
        {t.chats.settingBody}{!on && list.total > 0 && ` ${t.chats.settingOff}`}
      </Switch>
      {state === "failed" && <p role="alert" className="mt-2 text-[14px] leading-6 text-crux-text-primary">{t.chats.failed}</p>}
      {list.total > 0 && <button type="button" onClick={() => setAsking(true)} className={LINK}>{t.chats.removeAll}</button>}
      <dialog {...dialog} aria-label={t.chats.removeAllTitle} className="ask-prompt">
        {asking && (
          <div className="p-6 sm:p-7">
            <DeleteQuestion title={t.chats.removeAllTitle} body={t.chats.removeAllBody} onKeep={() => dialog.ref.current?.close()} onDelete={async () => {
              const ok = await store.removeAll();
              if (ok) { setAsking(false); onRemoved(); }
              return ok;
            }} />
          </div>
        )}
      </dialog>
    </Part>
  );
}

export function SettingsView({ accountId, person, onRetry, signOut, chats, chatList, onChatsRemoved, onForgetVisits, onLanguage }: LanguageSwitchProps & {
  accountId: string;
  person: Reading<Person>;
  onRetry: () => void;
  signOut: Kept["signOut"];
  chats: ChatStore | null;
  chatList: ChatList;
  onChatsRemoved: () => void;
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
        <AboutPart accountId={accountId} />
        {chats && chatList.status === "ready" && chatList.saving !== null && <Chats store={chats} list={chatList} onRemoved={onChatsRemoved} />}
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
