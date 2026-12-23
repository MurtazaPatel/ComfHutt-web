"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown } from "lucide-react";
import { FeedbackSheet } from "@/components/fg1";
import { submitFeedback } from "@/components/free-grade/writes";
import { trackEvent, trackPageView } from "@/lib/fg1/analytics";
import { getFg1DataProvider, type DataSource } from "@/lib/fg1/provider";
import { getVisibleChips, type ShowcaseChipId } from "@/lib/fg1/search";
import type { PublicIndexRow } from "@/lib/fg1/types";
import type { ServerGradeResult } from "@/lib/fg1-server";
import { QUESTIONS, questionsFor } from "@/lib/ask/answers";
import { topAreas } from "@/lib/ask/intent";
import { cn } from "@/lib/utils";
import { ChatHeader } from "./ChatHeader";
import { Composer } from "./Composer";
import { ProjectPicker } from "./ProjectPicker";
import { outcome, ReplyView, type ReplyActions } from "./ReplyView";
import { useAskThread, type Turn } from "./useAskThread";
import { prefersReducedMotion, useThreadScroll } from "./useThreadScroll";
import { useVisibleViewport } from "./useVisibleViewport";

const CHIP_LABELS: Record<ShowcaseChipId, string> = {
  top_grade: "A top-graded tower",
  behind_schedule: "Past the RERA completion date",
  good_price: "A great price for the area",
  near_metro: "Near a metro station",
};
const HOME_LABEL = "Type a project, builder or area";
const CHIP =
  "inline-flex min-h-11 shrink-0 touch-manipulation items-center rounded-full border border-crux-border bg-white px-4 text-[14px] text-crux-text-primary transition-colors duration-150 hover:border-crux-green-mid hover:bg-crux-green-tint focus-visible:rounded-full active:bg-crux-green-tint motion-reduce:transition-none";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Chip = { label: string; showcase?: ShowcaseChipId; area?: string };

/** What a screen reader hears when a reply lands. One line, not the whole card. */
function announcement(turn: Turn | undefined): string {
  if (!turn) return "";
  const { reply } = turn;
  switch (reply.type) {
    case "project":
      if (reply.stage === "loading") return `Finding the stored checks for ${reply.name}.`;
      if (reply.stage === "grading") return `Reading the stored checks for ${reply.name}.`;
      return `${reply.name}: ${outcome(reply)}.`;
    case "searching": return "Searching.";
    case "choose": return `${reply.rows.length} projects found. Choose one.`;
    case "no_match": return `${reply.query} is not in the catalog yet.`;
    case "unreachable": return "The project service is unavailable right now.";
    case "stopped": return "Stopped.";
    case "pointer": return "Typed questions can’t be answered yet.";
    case "answer": return [reply.answer.lead.text, `${reply.answer.points.length} points follow.`].join(" ");
  }
}

export interface AskChatProps {
  /** Set on /p/[id]: the chat opens on this project, already in the server HTML. */
  initial?: { projectId: string; result: ServerGradeResult };
  /** ASK_TYPED_ENABLED. Changes only what the box invites; the grade does not depend on it. */
  typedQuestions?: boolean;
  /** Home page only: the sections under the first screen, hidden once a chat opens. */
  children?: ReactNode;
}

export default function AskChat({ initial, typedQuestions = false, children }: AskChatProps) {
  const onHomePage = !initial;
  const provider = getFg1DataProvider();
  const [inChat, setInChat] = useState(!onHomePage);
  const [text, setText] = useState("");
  const [matches, setMatches] = useState<PublicIndexRow[] | null>(null);
  const [chips, setChips] = useState<Chip[]>([]);
  const [source, setSource] = useState<DataSource>("api");
  const [indexDown, setIndexDown] = useState(false);
  const [playing, setPlaying] = useState(false);

  const shell = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLUListElement>(null);
  const dockTop = useRef<number | null>(null);
  const lookup = useRef(0);
  const recovering = useRef(false);

  const onProject = useCallback((projectId: string) => {
    // The address follows the project, so the page can be shared or reloaded as it stands.
    window.history.replaceState({ askChat: true }, "", `/p/${projectId}`);
  }, []);
  const thread = useAskThread({ initial, onProject });
  const { turns, openId, subject, busy, loadProject, settle } = thread;
  const chatting = inChat && turns.length > 0;
  const last = turns.at(-1);
  const lastStage = last?.reply.type === "project" ? last.reply.stage : null;
  const { scroller, lastTurn, onScroll, away, jump } = useThreadScroll({ active: chatting, lastId: last?.id ?? null, openId, lastStage });
  useVisibleViewport(shell, chatting);

  useEffect(() => {
    trackPageView(initial ? { project_id: initial.projectId } : undefined);
    if (initial?.result.kind === "graded") trackEvent("grade_viewed", { project_id: initial.projectId });
    // Once per page. A later project reports itself when it loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A shared link whose server read failed tries once more from the browser.
  useEffect(() => {
    if (initial?.result.kind !== "unavailable" || recovering.current) return;
    recovering.current = true;
    void loadProject(1, initial.projectId, `Project ${initial.projectId}`);
  }, [initial, loadProject]);

  useEffect(() => {
    if (!onHomePage) return;
    let cancelled = false;
    provider.getIndex().then((index) => {
      if (cancelled) return;
      setSource(index.source);
      setIndexDown(index.data.rows.length === 0);
      const showcase = getVisibleChips(index.data.rows).map(({ id }) => ({ label: CHIP_LABELS[id], showcase: id }));
      const areas = topAreas(index.data.rows, 4).map((area) => ({ label: area, area }));
      setChips([...showcase.slice(0, 2), ...areas].slice(0, 4));
    }).catch(() => {
      if (!cancelled) setIndexDown(true);
    });
    return () => { cancelled = true; };
  }, [onHomePage, provider]);

  // Back returns to the first screen; forward returns to the chat, which is still in memory.
  useEffect(() => {
    if (!onHomePage) return;
    const onPopState = (event: PopStateEvent) => {
      const chat = Boolean(event.state?.askChat);
      if (!chat) settle();
      setInChat(chat);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [onHomePage, settle]);

  // The composer glides from the middle to the bottom instead of jumping.
  useIsoLayoutEffect(() => {
    const from = dockTop.current;
    dockTop.current = null;
    const element = dock.current;
    if (!chatting || from === null || !element || prefersReducedMotion()) return;
    const distance = from - element.getBoundingClientRect().top;
    element.animate?.(
      [{ transform: `translateY(${distance}px)` }, { transform: "translateY(0)" }],
      { duration: 250, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
  }, [chatting]);

  /** Every way into the chat goes through here. */
  function enter(action: () => void, focusInput = false) {
    if (!chatting) {
      dockTop.current = dock.current?.getBoundingClientRect().top ?? null;
      window.history.pushState({ askChat: true }, "", window.location.pathname);
      setInChat(true);
    }
    setText("");
    setMatches(null);
    lookup.current += 1;
    // On a phone the keyboard would hide the reply; on a desktop the buyer keeps typing.
    if (window.matchMedia("(pointer: coarse)").matches) input.current?.blur();
    else if (focusInput) input.current?.focus();
    action();
  }

  async function onType(value: string) {
    setText(value);
    if (chatting) return;
    const sequence = ++lookup.current;
    const query = value.trim();
    if (query.length < 2) {
      setMatches(null);
      return;
    }
    try {
      const response = await provider.search(query, { limit: 6 });
      if (sequence !== lookup.current) return;
      setSource(response.source);
      setMatches(response.data);
    } catch {
      if (sequence === lookup.current) setIndexDown(true);
    }
  }

  function onSend() {
    const message = text.trim();
    if (message) enter(() => thread.send(message), true);
  }

  async function onChip(chip: Chip) {
    if (chip.area) {
      const area = chip.area;
      enter(() => thread.send(area));
      return;
    }
    const tag = chip.showcase;
    const response = await provider.surprise({ tag }).catch(() => null);
    const row = response?.data;
    if (row) enter(() => thread.openProject(row, { name: "chip_used", tag }, chip.label));
    else setIndexDown(true);
  }

  const goHome = () => {
    settle();
    setInChat(false);
    setText("");
    window.history.pushState({}, "", "/");
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const actions: ReplyActions = {
    onPick: (row) => enter(() => thread.openProject(row), true),
    onRetry: (turn) => {
      // The button that was pressed is about to go, so keep keyboard focus somewhere useful.
      if (!window.matchMedia("(pointer: coarse)").matches) input.current?.focus();
      thread.retry(turn);
    },
    onReopen: thread.reopen,
    onGradingDone: thread.gradingDone,
    onPlayingChange: setPlaying,
  };

  const questions = subject ? questionsFor(subject) : [];
  const openReply = turns.find((turn) => turn.id === openId)?.reply;
  const showsHeading = openReply?.type === "project" && openReply.stage !== "loading" && openReply.stage !== "grading";
  const projectId = subject?.project.project_id;
  const page = chatting && projectId ? `/p/${projectId}` : "/";
  const chatLabel = typedQuestions ? "Ask a question or type another project" : "Type another project, builder or area";
  // The full label wraps on a small phone, so the box shows a shorter one.
  const chatPlaceholder = typedQuestions ? "Ask a question" : "Type another project";

  return (
    <>
      <div
        ref={shell}
        className={cn(
          "relative isolate flex flex-col bg-white",
          chatting ? "fixed inset-x-0 top-[var(--ask-top,0px)] z-40 h-[var(--ask-height,100dvh)]" : "min-h-svh",
        )}
      >
        {!chatting && (
          <div aria-hidden className="ask-wash -z-10">
            <span className="ask-light" />
            <span className="ask-light" />
            <span className="ask-light" />
            <span className="ask-glow" />
          </div>
        )}
        <ChatHeader
          showNewChat={chatting}
          onHome={onHomePage ? goHome : undefined}
          onNewChat={onHomePage ? () => { goHome(); thread.reset(); } : undefined}
        >
          <FeedbackSheet
            page={page}
            projectId={projectId}
            isGrading={lastStage === "grading" && playing}
            triggerWrapperClassName="contents"
            className="rounded-full! bg-transparent! shadow-none! text-crux-text-secondary!"
            onSubmit={submitFeedback}
            onOpen={() => trackEvent("feedback_opened", { project_id: projectId })}
            onSent={() => trackEvent("feedback_sent", { project_id: projectId })}
          />
        </ChatHeader>

        <main className="flex min-h-0 flex-1 flex-col">
          {chatting ? (
            <div className="relative min-h-0 flex-1">
              {!showsHeading && <h1 className="sr-only">CRUX chat</h1>}
              <div ref={scroller} onScroll={onScroll} role="region" aria-label="Conversation" tabIndex={0} className="ask-thread h-full overflow-y-auto overscroll-contain outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-crux-green-mid">
                <ol className="mx-auto w-full max-w-[768px] px-4 pt-4 sm:px-6">
                  {turns.map((turn) => (
                    <li
                      key={turn.id}
                      data-turn={turn.id}
                      tabIndex={-1}
                      ref={turn === last ? lastTurn : undefined}
                      className={cn("pb-10 outline-none", turn === last && "min-h-[var(--ask-turn,0px)]")}
                    >
                      {turn.said !== null && (
                        <div className="mb-6 flex justify-end">
                          <p className="ask-in max-w-[85%] whitespace-pre-wrap break-words rounded-3xl bg-crux-green-tint px-5 py-2.5 text-[16px] leading-6 text-crux-green-deep sm:max-w-[70%]">
                            <span className="sr-only">You: </span>{turn.said}
                          </p>
                        </div>
                      )}
                      <div className="min-w-0 break-words">
                        <span className="sr-only">CRUX: </span>
                        <ReplyView turn={turn} open={turn.id === openId} hasSubject={subject !== null} actions={actions} />
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              {away && (
                <button
                  type="button"
                  onClick={jump}
                  aria-label="Jump to latest"
                  title="Jump to latest"
                  className="ask-in absolute inset-x-0 bottom-4 mx-auto flex h-11 w-11 touch-manipulation items-center justify-center rounded-full border border-crux-border bg-white text-crux-text-primary shadow-[var(--shadow-premium-md)] hover:bg-crux-green-tint focus-visible:rounded-full"
                >
                  <ArrowDown aria-hidden size={18} />
                </button>
              )}
            </div>
          ) : (
            <div className="flex min-h-[26svh] flex-1 flex-col justify-end px-4 pb-8 sm:px-6">
              <h1 className="t-voice anim-rise text-center text-crux-ink" style={{ fontSize: "clamp(34px, 6vw, 52px)", lineHeight: 1.08 }}>
                Which property are you checking?
              </h1>
            </div>
          )}

          <div ref={dock} id="search" className={cn("relative z-10 mx-auto w-full max-w-[768px] shrink-0 px-4 sm:px-6", chatting && "bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))]")}>
            {chatting && (
              <>
                <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-6 h-6 bg-gradient-to-t from-white to-transparent" />
                <div className="-mx-4 sm:-mx-6">
                  <div role="group" aria-label={subject ? `Questions about ${subject.project.name}` : "Suggested questions"} className="ask-scroll-x flex min-h-11 gap-2 overflow-x-auto px-4 sm:px-6">
                    {subject && questions.map((question) => (
                      <button key={question} type="button" onClick={() => enter(() => thread.ask(question, subject))} className={cn(CHIP, "ask-in")}>
                        {QUESTIONS[question]}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
            <div className={chatting ? "pt-3" : undefined}>
              <Composer
                inputRef={input}
                value={text}
                onChange={(value) => void onType(value)}
                onSend={onSend}
                onStop={chatting && busy ? thread.stop : undefined}
                onArrowDown={matches?.length ? () => picker.current?.querySelector("button")?.focus() : undefined}
                label={chatting ? chatLabel : HOME_LABEL}
                placeholder={chatting ? chatPlaceholder : HOME_LABEL}
              />
            </div>
            {chatting && <p className="mt-2 text-center text-[12px] leading-4 text-crux-text-secondary [@media(max-height:500px)]:hidden">Preview, not a valuation. This chat isn’t saved.</p>}
          </div>

          {!chatting && (
            <div className="mx-auto min-h-[44svh] w-full max-w-[768px] px-4 pb-10 pt-4 sm:px-6">
              {matches === null ? (
                <div className="flex min-h-11 flex-wrap justify-center gap-2">
                  {chips.map((chip) => (
                    <button key={chip.label} type="button" onClick={() => void onChip(chip)} className={cn(CHIP, "ask-in")}>{chip.label}</button>
                  ))}
                </div>
              ) : matches.length > 0 ? (
                <ProjectPicker rows={matches} listRef={picker} onPick={actions.onPick} onLeave={() => input.current?.focus()} />
              ) : !indexDown && (
                <p className="text-center text-[14px] leading-6 text-crux-text-secondary">No match in the Ahmedabad catalog so far. Keep typing, or send it as it is.</p>
              )}
              <div className="mt-6 space-y-2 text-center text-[13px] leading-5 text-crux-text-secondary">
                {indexDown
                  ? <p>The project service is unavailable right now. Try again shortly; no grade has been guessed.</p>
                  : <p>Free, no sign-in. CRUX reads stored GujRERA records for Ahmedabad.</p>}
                {source === "fixture" && <p>Development fixture data.</p>}
              </div>
            </div>
          )}
        </main>
        <p className="sr-only" role="status" aria-live="polite">
          {chatting ? announcement(last) : matches === null ? "" : `${matches.length} matching projects.`}
        </p>
      </div>
      <div hidden={chatting}>{children}</div>
    </>
  );
}
