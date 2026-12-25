"use client";

import { useState, useSyncExternalStore } from "react";
import { Trash2 } from "lucide-react";
import { formatDate } from "@/components/fg1/format";
import { AboutQuestions } from "@/components/ask/AboutQuestions";
import { DeleteQuestion } from "@/components/ask/ChatList";
import { useDialog } from "@/components/ask/useDialog";
import { ABOUT_KEYS, aboutStore, NOTHING, type AboutKey } from "@/lib/ask/about-me";
import { useWords } from "@/lib/ask/words";
import { LINK, Part, Switch } from "./parts";

const noSubscribe = () => () => {};
const DELETE = "inline-flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full text-crux-text-secondary hover:bg-crux-bg-secondary hover:text-crux-text-primary focus-visible:rounded-full disabled:opacity-60";

/** Everything CRUX holds about the person, each with a way to change or delete it. Not there until the account has answered. */
export function AboutPart({ accountId }: { accountId: string }) {
  const t = useWords();
  const store = aboutStore(accountId);
  const { value } = useSyncExternalStore(store?.subscribe ?? noSubscribe, store?.get ?? (() => NOTHING), () => NOTHING);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const [changing, setChanging] = useState<AboutKey | null>(null);
  const [asking, setAsking] = useState(false);
  const dialog = useDialog(asking, () => setAsking(false));
  if (!store || !value) return null;
  const run = (work: Promise<boolean>) => { setState("busy"); void work.then((ok) => setState(ok ? "idle" : "failed")); };
  const busy = state === "busy";
  const something = value.notes.length > 0 || ABOUT_KEYS.some((key) => value.answers[key].length > 0);

  return (
    <Part title={t.about.title}>
      <Switch label={t.about.memory} on={value.memoryOn} busy={busy} onChange={(memoryOn) => run(store.save({ memoryOn }))}>
        {t.about.memoryBody}{!value.memoryOn && ` ${t.about.memoryOff}`}
      </Switch>
      {state === "failed" && <p role="alert" className="mt-2 text-[14px] leading-6 text-crux-text-primary">{t.about.failed}</p>}

      <h3 className="mt-5 text-[14px] font-medium leading-6 text-crux-text-primary">{t.about.yourAnswers}</h3>
      <ul className="mt-1 divide-y divide-crux-line">
        {ABOUT_KEYS.map((key) => {
          const { short, choices } = t.about.questions[key];
          const words: Record<string, string> = choices;
          const chosen = value.answers[key];
          return (
            <li key={key} className="flex min-h-14 items-center gap-2 py-1.5">
              <div className="min-w-0 flex-1 sm:flex sm:gap-4">
                <p className="text-[14px] leading-6 text-crux-text-secondary sm:w-44 sm:shrink-0">{short}</p>
                <p className="min-w-0 break-words text-[15px] leading-6 text-crux-text-primary">{chosen.length > 0 ? t.common.list(chosen.map((choice) => words[choice] ?? choice)) : <span className="text-crux-text-secondary">{t.about.notAnswered}</span>}</p>
              </div>
              <button type="button" onClick={() => setChanging(key)} aria-label={t.about.changeOne({ what: short })} className={LINK}>{chosen.length > 0 ? t.about.change : t.about.answer}</button>
              {chosen.length > 0 && <button type="button" disabled={busy} onClick={() => run(store.save({ answers: { [key]: [] } }))} aria-label={t.about.removeOne({ what: short })} className={DELETE}><Trash2 aria-hidden size={16} /></button>}
            </li>
          );
        })}
      </ul>

      <h3 className="mt-5 text-[14px] font-medium leading-6 text-crux-text-primary">{t.about.notes}</h3>
      {value.notes.length === 0 ? <p className="mt-1 text-[14px] leading-6 text-crux-text-secondary">{t.about.noNotes}</p> : (
        <ul className="mt-1 divide-y divide-crux-line">
          {value.notes.map(({ id, text, at, projectName, kind, wish }) => (
            <li key={id} className="flex min-h-14 items-center gap-2 py-1.5">
              <div className="min-w-0 flex-1">
                <p lang={wish ? undefined : "en"} className="break-words text-[15px] leading-6 text-crux-text-primary">{wish ? t.about.wishes[wish] : text}</p>
                <p className="text-[13px] leading-5 text-crux-text-secondary">{[kind && t.about.kinds[kind], projectName, formatDate(at, t)].filter(Boolean).join(", ")}</p>
              </div>
              <button type="button" disabled={busy} onClick={() => run(store.removeNote(id))} aria-label={t.about.removeOne({ what: wish ? t.about.wishes[wish] : text })} className={DELETE}><Trash2 aria-hidden size={16} /></button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4"><Switch label={t.about.share} on={value.shareOk} busy={busy} onChange={(shareOk) => run(store.save({ shareOk }))}>{t.about.shareHow}</Switch></div>
      {something && <button type="button" onClick={() => setAsking(true)} className={LINK}>{t.about.removeAll}</button>}

      {changing && <AboutQuestions store={store} about={value} only={changing} onClose={() => setChanging(null)} />}
      <dialog {...dialog} aria-label={t.about.removeAllTitle} className="ask-prompt">
        {asking && <div className="p-6 sm:p-7"><DeleteQuestion title={t.about.removeAllTitle} body={t.about.removeAllBody} onKeep={() => dialog.ref.current?.close()} onDelete={async () => { const ok = await store.removeAll(); if (ok) setAsking(false); return ok; }} /></div>}
      </dialog>
    </Part>
  );
}
