"use client";

import { useId, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { chatDays, MAX_TITLE, type ChatList as Chats, type ChatRow } from "@/lib/ask/chats";
import { useWords } from "@/lib/ask/words";
import type { Words } from "@/lib/ask/words/en";
import { cn } from "@/lib/utils";
import { useDialog } from "./useDialog";

/** A chat that starts with a pasted message or a ready-made answer has no first question, so its project names it. */
export const chatTitle = (row: ChatRow, t: Words) => row.title ?? row.projects.find(({ name }) => name)?.name ?? t.chats.unnamed;

const QUIET = "min-h-11 rounded-full text-[14px] font-medium text-crux-text-secondary hover:text-crux-text-primary focus-visible:rounded-full disabled:opacity-60";

export function ChatList({ list, openId, rowClassName, onOpen, onOptions, onMore }: {
  list: Chats;
  /** The chat on screen, marked in the list. */
  openId: string | null;
  rowClassName: string;
  onOpen: (id: string) => void;
  onOptions: (row: ChatRow) => void;
  onMore: () => Promise<boolean>;
}) {
  const t = useWords();
  const [more, setMore] = useState<"idle" | "busy" | "failed">("idle");
  const note = "mt-1 px-3 text-[13px] leading-5 text-crux-text-secondary";
  return (
    <section aria-label={t.chats.title} className="mt-6">
      <h2 className="px-3 text-[12px] font-medium leading-5 text-crux-text-secondary">{t.chats.title}</h2>
      {list.saving === false ? <p className={note}>{t.chats.off}</p> : list.rows.length === 0 && <p className={note}>{t.chats.empty}</p>}
      {chatDays(list.rows).map(({ day, rows }) => (
        <div key={day} className="mt-2">
          <h3 className="px-3 text-[12px] leading-5 text-crux-text-secondary">{t.chats.days[day]}</h3>
          <ul>
            {rows.map((row) => {
              const title = chatTitle(row, t);
              return (
                <li key={row.id} className="relative">
                  <button type="button" onClick={() => onOpen(row.id)} aria-current={row.id === openId ? "page" : undefined} className={cn(rowClassName, "pr-12")}>
                    <span className="min-w-0 flex-1 truncate" title={title}>{title}</span>
                  </button>
                  <button type="button" onClick={() => onOptions(row)} aria-label={t.chats.options({ title })} title={t.chats.optionsShort} aria-haspopup="dialog" className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center rounded-full text-crux-text-secondary hover:text-crux-text-primary focus-visible:rounded-full">
                    <MoreHorizontal aria-hidden size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {list.next && (
        <button type="button" disabled={more === "busy"} onClick={() => { setMore("busy"); void onMore().then((ok) => setMore(ok ? "idle" : "failed")); }} className={cn(rowClassName, "mt-1 text-crux-text-secondary")}>{t.chats.older}</button>
      )}
      {more === "failed" && <p role="alert" className={note}>{t.chats.olderFailed}</p>}
    </section>
  );
}

/** A question before something is deleted for good. It closes by itself only when it has worked. */
export function DeleteQuestion({ title, body, onDelete, onKeep }: { title: string; body: string; onDelete: () => Promise<boolean>; onKeep: () => void }) {
  const t = useWords();
  const id = useId();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  return (
    <div role="group" aria-labelledby={id}>
      <h2 id={id} className="t-h3 break-words text-crux-text-primary">{title}</h2>
      <p className="mt-3 text-[15px] leading-6 text-crux-text-secondary">{body}</p>
      {state === "failed" && <p role="alert" className="mt-3 text-[15px] leading-6 text-crux-text-primary">{t.chats.removeFailed}</p>}
      <div className="mt-6 flex flex-col gap-2">
        <button type="button" autoFocus onClick={onKeep} className="btn-crux min-h-12">{t.chats.keep}</button>
        <button type="button" disabled={state === "busy"} onClick={() => { setState("busy"); void onDelete().then((ok) => { if (!ok) setState("failed"); }); }} className={QUIET}>{t.chats.removeYes}</button>
      </div>
    </div>
  );
}

function Options({ row, onRename, onRemove, onClose }: { row: ChatRow; onRename: (title: string) => Promise<boolean>; onRemove: () => Promise<boolean>; onClose: () => void }) {
  const t = useWords();
  const id = useId();
  const [title, setTitle] = useState(chatTitle(row, t).slice(0, MAX_TITLE));
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  if (asking) return <DeleteQuestion title={t.chats.removeTitle} body={t.chats.removeBody} onDelete={onRemove} onKeep={onClose} />;
  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      if (!title.trim() || state === "busy") return;
      setState("busy");
      void onRename(title.trim()).then((ok) => { if (!ok) setState("failed"); });
    }}>
      <h2 className="t-h3 text-crux-text-primary">{t.chats.optionsShort}</h2>
      <label htmlFor={id} className="mt-4 block text-[14px] font-medium text-crux-text-primary">{t.chats.name}</label>
      <input id={id} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={MAX_TITLE} autoComplete="off" className="mt-2 block min-h-12 w-full rounded-[var(--radius-control)] border border-crux-border bg-white px-4 text-[16px] text-crux-text-primary outline-none focus:border-crux-green-mid focus:ring-4 focus:ring-crux-green/15" />
      {state === "failed" && <p role="alert" className="mt-3 text-[15px] leading-6 text-crux-text-primary">{t.chats.failed}</p>}
      <div className="mt-5 flex flex-col gap-2">
        <button type="submit" disabled={!title.trim() || state === "busy"} className="btn-crux min-h-12">{t.chats.saveName}</button>
        <button type="button" onClick={() => setAsking(true)} className={QUIET}>{t.chats.remove}</button>
      </div>
    </form>
  );
}

/** Rename or delete one chat. */
export function ChatOptions({ row, onRename, onRemove, onClose }: {
  row: ChatRow | null;
  /** Both answer whether it worked. The dialog stays open, and says so, when it did not. */
  onRename: (row: ChatRow, title: string) => Promise<boolean>;
  onRemove: (row: ChatRow) => Promise<boolean>;
  onClose: () => void;
}) {
  const t = useWords();
  const dialog = useDialog(row !== null, onClose);
  return (
    <dialog {...dialog} aria-label={t.chats.optionsShort} className="ask-prompt">
      {row && <div className="p-6 sm:p-7"><Options key={row.id} row={row} onRename={(title) => onRename(row, title)} onRemove={() => onRemove(row)} onClose={() => dialog.ref.current?.close()} /></div>}
    </dialog>
  );
}
