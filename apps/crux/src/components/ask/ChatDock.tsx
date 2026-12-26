"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";
import { WhatChanged } from "@/components/home/WhatChanged";
import type { Seen } from "@/components/home/useComeBack";
import type { QuestionId } from "@/lib/ask/answers";
import { setPending, type KeepAction } from "@/lib/ask/pending";
import { refFrom, type ProjectRef } from "@/lib/ask/project-ref";
import type { Quote } from "@/lib/ask/quote";
import { dismissNudge, type getVisit } from "@/lib/ask/visit";
import { useWords } from "@/lib/ask/words";
import type { GradePayload, PublicIndexRow } from "@/lib/fg1/types";
import { live } from "@/lib/live/live";
import { cn } from "@/lib/utils";
import { CHIP } from "./chat-parts";
import { Composer } from "./Composer";
import { EffortMenu, HighGone } from "./EffortMenu";
import { FocusMenu } from "./FocusMenu";
import type { useAskThread } from "./useAskThread";
import type { useChats } from "./useChats";

type Visited = ReturnType<typeof getVisit>["projects"];
type Thread = ReturnType<typeof useAskThread>;

interface ChatDockProps {
  dockRef: RefObject<HTMLDivElement | null>;
  chatting: boolean;
  typedQuestions: boolean;
  /** The two projects the invitation to sign in would compare. Null when there is no invitation. */
  nudge: Visited | null;
  /** Projects opened on this visit. */
  visit: Visited;
  signInHref: string;
  invitation: ReactNode;
  changedHere: (Seen & { owner: string | null }) | null;
  onDismissSince: () => void;
  focus: Thread["focus"];
  choices: { id: string; name: string }[];
  setFocus: Thread["setFocus"];
  onSay: (message: string) => void;
  /** The record the ready questions are about. */
  about: GradePayload | null;
  subject: GradePayload | null;
  questions: QuestionId[];
  onWhereToStart: () => void;
  onAsk: (question: QuestionId, about: GradePayload) => void;
  other: Visited[number] | undefined;
  onKeep: (action: KeepAction, ...projects: ProjectRef[]) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  text: string;
  onType: (value: string) => Promise<void>;
  onSend: () => void;
  busy: boolean;
  onStop: Thread["stop"];
  matches: PublicIndexRow[] | null;
  picker: RefObject<HTMLUListElement | null>;
  quote: Quote | null;
  onRemoveQuote: () => void;
  onCancelEdit: (() => void) | undefined;
  saving: ReturnType<typeof useChats>["saving"];
}

/**
 * The box, and while chatting what stands above and under it. It is the same element on the first screen and in the
 * chat, so the box can glide between the two and what is being typed is never lost.
 */
export function ChatDock({
  dockRef, chatting, typedQuestions, nudge, visit, signInHref, invitation, changedHere, onDismissSince, focus, choices, setFocus, onSay,
  about, subject, questions, onWhereToStart, onAsk, other, onKeep, inputRef, text, onType, onSend, busy, onStop, matches, picker, quote,
  onRemoveQuote, onCancelEdit, saving,
}: ChatDockProps) {
  const t = useWords();
  const resting = !useSyncExternalStore(live.subscribe, live.get, live.server).chat && typedQuestions;
  const chatLabel = typedQuestions ? t.box.message : t.box.search;
  // The full label wraps on a small phone, so the box shows a shorter one.
  const chatPlaceholder = typedQuestions ? t.box.messageShort : t.box.searchShort;

  return (
    <div ref={dockRef} id="search" className={cn("relative z-10 mx-auto w-full max-w-[768px] shrink-0 px-4 sm:px-6", chatting && "bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))]")}>
      {chatting && (
        <>
          {nudge && (
            <div role="note" className="ask-in relative mb-2 flex items-center gap-1 rounded-[var(--radius-card)] bg-crux-green-tint py-0.5 pl-4 pr-1 text-[14px] leading-5 text-crux-green-deep">
              <p className="min-w-0 flex-1 py-2.5">
                {t.chat.nudge({ count: visit.length })}{" "}
                <Link href={signInHref} prefetch={false} onClick={() => { setPending({ action: "compare", projects: nudge }); dismissNudge(); }} className="-my-2 inline-block py-2 font-medium text-crux-green-dark underline underline-offset-4">{t.chat.nudgeSignIn}</Link>
              </p>
              <button type="button" onClick={dismissNudge} aria-label={t.common.dismiss} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/60 focus-visible:rounded-full"><X aria-hidden size={16} /></button>
            </div>
          )}
          {invitation}
          {changedHere && (
            <div role="note" className="ask-in relative mb-2 flex items-start gap-1 rounded-[var(--radius-card)] bg-crux-green-tint py-0.5 pl-4 pr-1">
              <WhatChanged before={changedHere.before} payload={changedHere.payload} changes={changedHere.changes} className="max-h-[28svh] min-w-0 flex-1 overflow-y-auto py-2.5" />
              <button type="button" onClick={onDismissSince} aria-label={t.common.dismiss} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-crux-green-deep hover:bg-white/60 focus-visible:rounded-full"><X aria-hidden size={16} /></button>
            </div>
          )}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-6 h-6 bg-gradient-to-t from-white to-transparent" />
          <div className="-mx-4 flex min-h-11 items-start gap-2 pl-4 sm:-mx-6 sm:pl-6">
            {typedQuestions && (
              <FocusMenu
                current={focus && { id: focus.id, name: focus.name }}
                others={choices}
                onSwitch={(item) => { setFocus({ builder: null, area: null, ...item }); inputRef.current?.focus(); }}
                onCompare={(item) => { if (focus) onSay(t.focus.compareQuestion({ project: focus.name, other: item.name })); }}
              />
            )}
            <div role="group" aria-label={about ? t.chat.questionsAbout({ project: about.project.name }) : t.chat.suggested} className="ask-scroll-x ask-fade-end flex min-h-11 min-w-0 flex-1 gap-2 overflow-x-auto pr-4 sm:pr-6 md:flex-wrap md:overflow-visible">
              {typedQuestions && subject && about === subject && (subject.starting_points?.length ?? 0) > 0 && (
                <button type="button" onClick={onWhereToStart} className={cn(CHIP, "ask-in")}>{t.chat.whereToStart}</button>
              )}
              {about && questions.map((question) => (
                <button key={question} type="button" onClick={() => onAsk(question, about)} className={cn(CHIP, "ask-in")}>
                  {t.questions[question]}
                </button>
              ))}
              {other && subject && (
                <button type="button" onClick={() => onKeep("compare", other, refFrom(subject))} className={cn(CHIP, "ask-in")}>{t.chat.compareWith({ project: other.name })}</button>
              )}
            </div>
          </div>
        </>
      )}
      <div className={chatting ? "pt-3" : undefined}>
        <Composer
          inputRef={inputRef}
          value={text}
          onChange={(value) => void onType(value)}
          onSend={onSend}
          onStop={chatting && busy ? onStop : undefined}
          onArrowDown={matches?.length ? () => picker.current?.querySelector("button")?.focus() : undefined}
          quote={quote}
          extra={typedQuestions && !resting ? <EffortMenu className={chatting ? undefined : "max-sm:hidden"} /> : undefined}
          onRemoveQuote={onRemoveQuote}
          onCancelEdit={onCancelEdit}
          label={quote ? t.box.aboutQuote : chatting ? chatLabel : t.home.boxLabel}
          placeholder={quote ? t.box.aboutQuote : chatting ? chatPlaceholder : t.home.boxLabel}
        />
      </div>
      {resting && <p role="status" className="mt-2 text-center text-[13px] leading-5 text-crux-text-secondary">{t.effort.chatResting}</p>}
      {typedQuestions && !resting && <HighGone />}
      {chatting && <p className="mt-2 text-center text-[12px] leading-4 text-crux-text-secondary [@media(max-height:500px)]:hidden">{saving === "yes" && typedQuestions ? t.chats.box : saving === "unknown" ? t.chats.boxUnknown : t.box.notSaved}</p>}
    </div>
  );
}
