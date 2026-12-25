"use client";

import type { RefObject, UIEventHandler } from "react";
import { ArrowDown } from "lucide-react";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";
import { ReplyView, type ReplyActions, type ReplyContext } from "./ReplyView";
import { NotSavedNote, OldNote } from "./SavedChat";
import type { Turn } from "./useAskThread";

interface ChatThreadProps {
  turns: Turn[];
  /** The open card names its project in a heading, so the page needs no other. */
  showsHeading: boolean;
  scroller: RefObject<HTMLDivElement | null>;
  onScroll: UIEventHandler<HTMLDivElement>;
  lastTurn: RefObject<HTMLLIElement | null>;
  lastReply: Turn | undefined;
  openId: number | null;
  hasSubject: boolean;
  context: Omit<ReplyContext, "latest">;
  actions: ReplyActions;
  onNew: () => void;
  /** The reader has scrolled away from the latest reply. */
  away: boolean;
  jump: () => void;
}

/** The conversation and the button back to its end. */
export function ChatThread({ turns, showsHeading, scroller, onScroll, lastTurn, lastReply, openId, hasSubject, context, actions, onNew, away, jump }: ChatThreadProps) {
  const t = useWords();
  return (
    <div className="relative min-h-0 flex-1">
      {!showsHeading && <h1 className="sr-only">{t.chat.title}</h1>}
      <div ref={scroller} onScroll={onScroll} role="region" aria-label={t.chat.conversation} tabIndex={0} className="ask-thread h-full overflow-y-auto overscroll-contain outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-crux-green-mid">
        <ol data-ask="" className="mx-auto w-full max-w-[768px] px-4 pt-4 sm:px-6">
          {turns.map((turn) => (
            <li
              key={turn.id}
              data-turn={turn.id}
              data-ask-project={turn.reply.type === "agent" ? turn.reply.ask.project?.id : turn.reply.type === "project" ? turn.reply.projectId : turn.reply.type === "answer" ? turn.reply.answer.projectId : undefined}
              tabIndex={-1}
              ref={turn === lastReply ? lastTurn : undefined}
              className={cn("pb-10 outline-none", turn === lastReply && "min-h-[var(--ask-turn,0px)]")}
            >
              {turn.said !== null && (
                <div className="mb-6 flex flex-col items-end">
                  {turn.reply.type === "agent" && turn.reply.ask.mode === "check_claims" && <p className="mb-1.5 text-[13px] leading-5 text-crux-text-secondary">{t.chat.whatYouWereTold}</p>}
                  {turn.reply.type === "agent" && turn.reply.ask.quote && (
                    <p className="ask-in mb-1.5 line-clamp-3 max-w-[85%] break-words border-l-2 border-crux-green pl-3 text-[14px] leading-5 text-crux-text-secondary sm:max-w-[70%]"><span className="sr-only">{t.chat.about} </span>{turn.reply.ask.quote.text}</p>
                  )}
                  <p className="ask-in max-w-[85%] whitespace-pre-wrap break-words rounded-3xl bg-crux-green-tint px-5 py-2.5 text-[16px] leading-6 text-crux-green-deep sm:max-w-[70%]">
                    <span className="sr-only">{t.chat.you} </span>{turn.said}
                  </p>
                </div>
              )}
              <div className="min-w-0 break-words">
                <span className="sr-only">{t.chat.crux} </span>
                {turn.old && <OldNote old={turn.old} held={turn.reply.type === "held"} />}
                <ReplyView turn={turn} open={turn.id === openId} hasSubject={hasSubject} context={{ ...context, latest: turn === lastReply }} actions={actions} />
                <NotSavedNote kept={turn.kept} onNew={onNew} />
              </div>
              {turn === lastReply && turn.reply.type !== "project" && <span data-end="" aria-hidden className="block h-px" />}
            </li>
          ))}
        </ol>
      </div>
      {away && (
        <button
          type="button"
          onClick={jump}
          aria-label={t.chat.jump}
          title={t.chat.jump}
          className="ask-in absolute inset-x-0 bottom-4 mx-auto flex h-11 w-11 touch-manipulation items-center justify-center rounded-full border border-crux-border bg-white text-crux-text-primary shadow-[var(--shadow-premium-md)] hover:bg-crux-green-tint focus-visible:rounded-full"
        >
          <ArrowDown aria-hidden size={18} />
        </button>
      )}
    </div>
  );
}
