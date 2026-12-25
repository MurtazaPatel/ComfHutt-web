"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { formatDate } from "@/components/fg1/format";
import type { ChatStore, OldChat } from "@/lib/ask/chats";
import { readGrade } from "@/lib/ask/grades";
import { useWords } from "@/lib/ask/words";
import type { GradePayload } from "@/lib/fg1/types";
import { Frame, Retry } from "./KeptViews";
import type { Turn } from "./useAskThread";

/** While a saved chat is read. It is shown only when all of it is here, so nothing moves under the reader. */
export function ChatOpening({ store, id, onOpened, onNew }: {
  store: ChatStore;
  id: string;
  onOpened: (chat: OldChat, grades: ReadonlyMap<string, GradePayload>) => void;
  onNew: () => void;
}) {
  const t = useWords();
  const [state, setState] = useState<"loading" | "gone" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const begin = useEffectEvent(() => store.read(id, t));
  const finish = useEffectEvent(async (answer: Awaited<ReturnType<ChatStore["read"]>>, isOver: () => boolean) => {
    if (!answer.ok) return setState(answer.gone ? "gone" : "failed");
    // Ready-made answers are written again from the record of today.
    const needed = new Set(answer.value.turns.flatMap(({ ready, withheld }) => (ready && !withheld ? [ready.projectId] : [])));
    const grades = new Map<string, GradePayload>();
    await Promise.all([...needed].map((project) => readGrade(project).then(({ payload }) => { grades.set(project, payload); }, () => {})));
    if (!isOver()) onOpened(answer.value, grades);
  });
  useEffect(() => {
    let over = false;
    void begin().then((answer) => { if (!over) void finish(answer, () => over); });
    return () => { over = true; };
  }, [store, id, attempt]);
  return (
    <Frame view="chats">
      <p role="status" className="mt-6 max-w-[52ch] text-[16px] leading-7 text-crux-text-primary">
        {state === "loading" ? <span className="flex items-center gap-3 text-crux-text-secondary"><span aria-hidden className="ask-wait h-2.5 w-2.5 shrink-0 rounded-full bg-crux-green" />{t.chats.opening}</span> : state === "gone" ? t.chats.gone : t.chats.openFailed}
      </p>
      {state === "failed" && <Retry onClick={() => { setState("loading"); setAttempt((count) => count + 1); }} />}
      {state === "gone" && <button type="button" onClick={onNew} className="btn-crux mt-5">{t.menu.newCheck}</button>}
    </Frame>
  );
}

const NOTE = "text-[13px] leading-5 text-crux-text-secondary";

/** Above an answer from a saved chat: when it was given, and whether the record has changed since. */
export function OldNote({ old, held }: { old: NonNullable<Turn["old"]>; held: boolean }) {
  const t = useWords();
  const date = formatDate(old.at, t);
  const changed = old.since.length > 0;
  if (held) return <p className={`${NOTE} mb-2`}>{t.chats.on({ date })}</p>;
  if (old.again) return <p className={`${NOTE} mb-3`}>{(changed ? t.chats.againChanged : t.chats.again)({ date })}</p>;
  return (
    <p className={`${NOTE} mb-3`}>
      {t.chats.on({ date })}
      {old.since.map(({ id, name }) => <span key={id} className="block text-crux-text-primary">{t.chats.since({ project: name ?? t.chat.projectNumber({ id }) })}</span>)}
    </p>
  );
}

/** Under an answer that is not in the account although it should be. Switched off by the person, or not known: nothing. */
export function NotSavedNote({ kept, onNew }: { kept: Turn["kept"]; onNew: () => void }) {
  const t = useWords();
  if (!kept || kept.saved || kept.reason === "off" || kept.reason === "late") return null;
  return (
    <p role="status" className={`${NOTE} mt-4`}>
      {kept.reason === "full" ? t.chats.full : kept.reason === "long" ? t.chats.long : t.chats.notSaved}
      {kept.reason === "long" && <> <button type="button" onClick={onNew} className="-my-3 min-h-11 font-medium text-crux-green-dark underline underline-offset-4">{t.menu.newCheck}</button></>}
    </p>
  );
}
