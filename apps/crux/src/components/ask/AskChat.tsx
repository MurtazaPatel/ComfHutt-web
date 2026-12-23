"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowDown, X } from "lucide-react";
import { FeedbackSheet } from "@/components/fg1";
import { submitFeedback } from "@/components/free-grade/writes";
import { trackEvent, trackPageView } from "@/lib/fg1/analytics";
import { getFg1DataProvider, type DataSource } from "@/lib/fg1/provider";
import { getVisibleChips, type ShowcaseChipId } from "@/lib/fg1/search";
import type { PublicIndexRow } from "@/lib/fg1/types";
import type { ServerGradeResult } from "@/lib/fg1-server";
import { CHAT_HOME } from "@/config/ask";
import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import { nextQuestions, QUESTIONS } from "@/lib/ask/answers";
import { MAX_COMPARE } from "@/lib/ask/compare";
import { takeHandoff } from "@/lib/ask/handoff";
import { topAreas } from "@/lib/ask/intent";
import type { KeptStore } from "@/lib/ask/kept";
import { clearPending, setPending, takePending, type KeepAction, type Pending } from "@/lib/ask/pending";
import { refFrom, type ProjectRef } from "@/lib/ask/project-ref";
import { dismissNudge, getServerVisit, getVisit, recordProject, subscribeVisit } from "@/lib/ask/visit";
import { withReturn } from "@/lib/auth/return-path";
import { cn } from "@/lib/utils";
import { ChatHeader } from "./ChatHeader";
import { Composer } from "./Composer";
import { HomeLine } from "./HomeLine";
import { ChecklistView, CompareView, SavedView, SignedOutView } from "./KeptViews";
import { ProjectPicker } from "./ProjectPicker";
import { ProjectTools } from "./ProjectTools";
import { outcome, ReplyView, type ReplyActions } from "./ReplyView";
import { DockedSidebar, SidebarDrawer, type SidebarProps } from "./Sidebar";
import { SignInPrompt } from "./SignInPrompt";
import { useAskThread, type Turn } from "./useAskThread";
import { useKept } from "./useKept";
import { prefersReducedMotion, useThreadScroll } from "./useThreadScroll";
import { useVisibleViewport } from "./useVisibleViewport";
import { viewFromPath, type AskView, type KeptView } from "./views";

const CHIP_LABELS: Record<ShowcaseChipId, string> = {
  top_grade: "A top-graded tower",
  behind_schedule: "Past the RERA completion date",
  good_price: "A great price for the area",
  near_metro: "Near a metro station",
};
const HOME_LABEL = "Type a project, builder or area";
const CHIP =
  "inline-flex min-h-11 shrink-0 touch-manipulation items-center rounded-full border border-crux-border bg-white px-4 text-[14px] text-crux-text-primary transition-[background-color,border-color,transform] duration-150 hover:border-crux-green-mid hover:bg-crux-green-tint focus-visible:rounded-full active:scale-[0.98] active:bg-crux-green-tint motion-reduce:transition-none";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Chip = { label: string; row?: PublicIndexRow; showcase?: ShowcaseChipId; area?: string };
type Notice = { text: string; action?: { label: string; run: () => void } };

const NOTICE_MS = 9000;
const NOT_KEPT: Notice = { text: "This could not be kept. This browser may be blocking storage, or its space is full." };

/** Folded or not, for as long as the tab is open. Not stored, so a page never opens and then shifts. */
let sidebarOpen = true;

/** The launch projects first, then ways in that the index can really answer. Names only, never a grade. */
export function homeChips(rows: PublicIndexRow[]): Chip[] {
  const launch = LAUNCH_PROJECTS.flatMap(({ id, label }) => {
    const row = rows.find((item) => item.id === id);
    return row ? [{ label, row }] : [];
  });
  const showcase = getVisibleChips(rows).map(({ id }) => ({ label: CHIP_LABELS[id], showcase: id }));
  const areas = topAreas(rows, 4).map((area) => ({ label: area, area }));
  return [...launch, ...showcase.slice(0, 2), ...areas].slice(0, 4);
}

function glide(element: HTMLElement | null, from: number | null) {
  if (!element || from === null || prefersReducedMotion()) return;
  const distance = from - element.getBoundingClientRect().top;
  if (Math.abs(distance) < 2) return;
  element.animate?.(
    [{ transform: `translateY(${distance}px)` }, { transform: "translateY(0)" }],
    { duration: 250, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
  );
}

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
  /** Set on /ask/saved and the other kept screens. */
  initialView?: KeptView;
  /** ASK_TYPED_ENABLED. Changes only what the box invites; the grade does not depend on it. */
  typedQuestions?: boolean;
}

export default function AskChat({ initial, initialView, typedQuestions = false }: AskChatProps) {
  const provider = getFg1DataProvider();
  const [view, setView] = useState<AskView>(initialView ?? "chat");
  const [inChat, setInChat] = useState(Boolean(initial));
  const [text, setText] = useState("");
  const [matches, setMatches] = useState<PublicIndexRow[] | null>(null);
  const [chips, setChips] = useState<Chip[]>([]);
  const [source, setSource] = useState<DataSource>("api");
  const [indexDown, setIndexDown] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [docked, setDocked] = useState(sidebarOpen);
  const [drawer, setDrawer] = useState(false);
  const [prompt, setPrompt] = useState<Pending | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  /** Projects chosen to compare. Null until someone chooses: then the latest saved ones stand in. */
  const [picked, setPicked] = useState<string[] | null>(null);
  const [checklistFor, setChecklistFor] = useState<ProjectRef | null>(null);

  const { viewer, store, kept } = useKept();
  const visit = useSyncExternalStore(subscribeVisit, getVisit, getServerVisit);

  const shell = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLUListElement>(null);
  const dockTop = useRef<number | null>(null);
  const lookup = useRef(0);
  const recovering = useRef(false);
  const seenView = useRef(view);

  const onProject = useCallback((projectId: string) => {
    // The address follows the project, so the page can be shared or reloaded as it stands. A result that
    // lands after someone has moved to another screen leaves that screen's address alone.
    const { pathname } = window.location;
    if (pathname.startsWith("/p/") || (pathname === CHAT_HOME && window.history.state?.askChat)) {
      window.history.replaceState({ askChat: true }, "", `/p/${projectId}`);
    }
  }, []);
  const thread = useAskThread({ initial, onProject });
  const { turns, openId, subject, busy, loadProject, settle } = thread;
  const atHome = view === "chat" && !(inChat && turns.length > 0);
  const chatting = view === "chat" && !atHome;
  const last = turns.at(-1);
  const lastStage = last?.reply.type === "project" ? last.reply.stage : null;
  const { scroller, lastTurn, onScroll, away, jump } = useThreadScroll({ active: chatting, lastId: last?.id ?? null, openId, lastStage });
  useVisibleViewport(shell, true);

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
    if (!atHome) return;
    let cancelled = false;
    provider.getIndex().then((index) => {
      if (cancelled) return;
      setSource(index.source);
      setIndexDown(index.data.rows.length === 0);
      setChips(homeChips(index.data.rows));
    }).catch(() => {
      if (!cancelled) setIndexDown(true);
    });
    return () => { cancelled = true; };
  }, [atHome, provider]);

  // A project joins "This visit" once its result is on screen, whatever that result is.
  useEffect(() => {
    for (const { reply } of turns) {
      if (reply.type === "project" && reply.payload && (reply.stage === "graded" || reply.stage === "not_graded")) {
        recordProject({ ...refFrom(reply.payload), outcome: outcome(reply) });
      }
    }
  }, [turns]);

  // Back and forward move between the first screen, the chat and the kept screens. All stay in memory.
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const next = viewFromPath(window.location.pathname);
      if (!next) return; // Leaving the chat. The page that is arriving takes over.
      const chat = next === "chat" && (Boolean(event.state?.askChat) || window.location.pathname.startsWith("/p/"));
      if (!chat) settle();
      setView(next);
      if (next === "chat") setInChat(chat);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [settle]);

  // The box glides from the middle to the bottom instead of jumping.
  useIsoLayoutEffect(() => {
    const from = dockTop.current;
    dockTop.current = null;
    if (chatting) glide(dock.current, from);
  }, [chatting]);

  // A new screen is announced by moving to its title.
  useEffect(() => {
    if (seenView.current === view) return;
    seenView.current = view;
    if (view !== "chat") shell.current?.querySelector<HTMLElement>("[data-view-title]")?.focus();
  }, [view]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  /** Every way into the chat goes through here. */
  function enter(action: () => void, focusInput = false, from?: number) {
    if (!chatting) {
      dockTop.current = from ?? dock.current?.getBoundingClientRect().top ?? null;
      window.history.pushState({ askChat: true }, "", CHAT_HOME);
      setView("chat");
      setInChat(true);
    }
    setNotice(null);
    setText("");
    setMatches(null);
    lookup.current += 1;
    // On a phone the keyboard would hide the reply; on a desktop the buyer keeps typing.
    if (window.matchMedia("(pointer: coarse)").matches) input.current?.blur();
    else if (focusInput) input.current?.focus();
    action();
  }

  // Arriving from the landing page: the box carries on from where it stood, with what was typed in it.
  useIsoLayoutEffect(() => {
    const arrived = takeHandoff();
    if (!arrived) return;
    const { row, text: typed, top } = arrived;
    if (row) enter(() => thread.openProject(row), true, top);
    else if (typed) enter(() => thread.send(typed), true, top);
    else {
      glide(dock.current, top ?? null);
      if (!window.matchMedia("(pointer: coarse)").matches) input.current?.focus({ preventScroll: true });
    }
    // Once, on arrival.
  }, []);

  function openView(next: KeptView) {
    settle();
    setNotice(null); // It spoke about the screen being left, and would cover the next title.
    if (view !== next) window.history.pushState({}, "", `${CHAT_HOME}/${next}`);
    setView(next);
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
    const { row: launch } = chip;
    if (launch) {
      enter(() => thread.openProject(launch));
      return;
    }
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
    if (!atHome) {
      settle();
      setView("chat");
      setInChat(false);
      window.history.pushState({}, "", CHAT_HOME);
    }
    setText("");
    setMatches(null);
  };
  const newCheck = () => {
    goHome();
    thread.reset();
    if (atHome && !window.matchMedia("(pointer: coarse)").matches) input.current?.focus();
  };

  /** Show a project again: in place if it is still in this chat, otherwise read afresh. */
  const openRef = (project: ProjectRef) => {
    const turn = turns.findLast(({ reply }) => reply.type === "project" && reply.projectId === project.id && reply.payload !== null);
    if (!turn) {
      enter(() => thread.openProject({ id: project.id, n: project.name }));
      return;
    }
    if (!chatting) window.history.pushState({ askChat: true }, "", `/p/${project.id}`);
    else window.history.replaceState({ askChat: true }, "", `/p/${project.id}`);
    setView("chat");
    setInChat(true);
    thread.reopen(turn.id);
  };

  const setDockedOpen = (open: boolean) => {
    sidebarOpen = open;
    setDocked(open);
  };

  const onNotKept = useCallback(() => setNotice(NOT_KEPT), []);

  async function finish(keeper: KeptStore, { action, projects }: Pending) {
    const [first] = projects;
    if (!first) return;
    if (action === "checklist") {
      setChecklistFor(first);
      openView("checklist");
      return;
    }
    if (!await keeper.save(projects)) {
      setNotice(NOT_KEPT);
      return;
    }
    if (action === "save") {
      setNotice({ text: `Saved ${first.name} on this device.`, action: { label: "See saved", run: () => openView("saved") } });
      return;
    }
    const chosen = [...(picked ?? []), ...projects.map((project) => project.id)];
    // One project is not a comparison, so the latest saved one joins it when there is one.
    if (new Set(chosen).size < 2) chosen.unshift(...keeper.get().projects.map((project) => project.id).filter((id) => !chosen.includes(id)).slice(0, 1));
    setPicked([...new Set(chosen)].slice(-MAX_COMPARE));
    openView("compare");
  }

  // Back from signing in: finish what was tapped before it.
  useEffect(() => {
    if (!store) return;
    const waiting = takePending();
    if (waiting) void Promise.resolve().then(() => finish(store, waiting));
    // Runs when someone becomes signed in, and never again for the same tap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store]);

  function removeSaved(project: ProjectRef) {
    if (!store) return;
    void store.remove(project.id).then((ok) => setNotice(ok
      ? { text: `Removed ${project.name}.`, action: { label: "Undo", run: () => void store.save([project]) } }
      : NOT_KEPT));
  }

  function removeChecklist(project: ProjectRef) {
    if (!store) return;
    const items = store.get().checklists[project.id]?.items ?? [];
    setChecklistFor(null);
    void store.removeChecklist(project.id).then((ok) => setNotice(ok
      ? { text: `Deleted the checklist for ${project.name}.`, action: { label: "Undo", run: () => void store.putChecklist(project, items) } }
      : NOT_KEPT));
  }

  /** Save, Compare or Checklist was tapped. Signed out, the tap is remembered and signing in is offered. */
  const onKeep = (action: KeepAction, ...projects: ProjectRef[]) => {
    const wanted: Pending = { action, projects };
    if (!store) {
      setPending(wanted);
      setPrompt(wanted);
    } else if (action === "save" && projects[0] && kept.projects.some((item) => item.id === projects[0]?.id)) removeSaved(projects[0]);
    else void finish(store, wanted);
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
    tools: (project, only) => <ProjectTools project={visit.projects.find((item) => item.id === project.id) ?? project} kept={kept} onKeep={onKeep} only={only} />,
  };

  const asked = turns.flatMap(({ reply }) => (reply.type === "answer" && reply.answer.projectId === subject?.project.project_id ? [reply.answer.question] : []));
  const questions = subject ? nextQuestions(subject, asked) : [];
  const openReply = turns.find((turn) => turn.id === openId)?.reply;
  const showsHeading = openReply?.type === "project" && openReply.stage !== "loading" && openReply.stage !== "grading";
  const projectId = subject?.project.project_id;
  const here = view !== "chat" ? `${CHAT_HOME}/${view}` : chatting && projectId ? `/p/${projectId}` : CHAT_HOME;
  const signInHref = withReturn("/signin", here);
  const [newest, before] = visit.projects;
  const nudge = visit.nudge === "showing" && viewer === "out" && subject && newest && before ? [before, newest] : null;
  const other = subject && !nudge ? visit.projects.find((project) => project.id !== projectId) : undefined;
  const chatLabel = typedQuestions ? "Ask a question or type another project" : "Type another project, builder or area";
  // The full label wraps on a small phone, so the box shows a shorter one.
  const chatPlaceholder = typedQuestions ? "Ask a question" : "Type another project";

  const sidebar: SidebarProps = {
    view, viewer, kept, signInHref, visit: visit.projects,
    openId: chatting ? projectId : undefined,
    onNewCheck: newCheck,
    onProject: openRef,
    onView: openView,
    onSignIn: clearPending,
  };

  return (
    <div ref={shell} className="fixed inset-x-0 top-[var(--ask-top,0px)] z-40 flex h-[var(--ask-height,100dvh)] bg-white">
      <DockedSidebar {...sidebar} open={docked} onHide={() => setDockedOpen(false)} />
      <SidebarDrawer {...sidebar} open={drawer} onClose={() => setDrawer(false)} />
      <SignInPrompt pending={store ? null : prompt} returnTo={here} onClose={() => { setPrompt(null); clearPending(); }} />
      <div className="relative isolate flex min-w-0 flex-1 flex-col">
        {atHome && (
          <div aria-hidden className="ask-wash -z-10">
            <span className="ask-light" />
            <span className="ask-light" />
            <span className="ask-light" />
            <span className="ask-glow" />
          </div>
        )}
        <ChatHeader
          sidebarOpen={docked}
          onOpenSidebar={() => setDockedOpen(true)}
          onOpenDrawer={() => setDrawer(true)}
          onHome={goHome}
          onNewCheck={newCheck}
          showNewCheck={!atHome}
          signInHref={viewer === "out" ? signInHref : null}
          onSignIn={clearPending}
        >
          <FeedbackSheet
            page={here}
            projectId={projectId}
            isGrading={lastStage === "grading" && playing}
            triggerWrapperClassName="contents"
            className="rounded-full! bg-transparent! shadow-none! text-crux-text-secondary!"
            onSubmit={submitFeedback}
            onOpen={() => trackEvent("feedback_opened", { project_id: projectId })}
            onSent={() => trackEvent("feedback_sent", { project_id: projectId })}
          />
        </ChatHeader>
        <div role="status" className="pointer-events-none absolute inset-x-0 top-16 z-30 flex justify-center px-4">
          {notice && (
            <div className="ask-in pointer-events-auto flex max-w-full items-center gap-1 rounded-[22px] border border-crux-border bg-white py-0.5 pl-5 pr-1 text-[14px] leading-5 text-crux-text-primary shadow-[var(--shadow-premium-md)]">
              <span className="min-w-0 break-words py-2">{notice.text}</span>
              {notice.action && <button type="button" onClick={() => { notice.action?.run(); setNotice(null); }} className="min-h-11 shrink-0 rounded-full px-3 font-medium text-crux-green-dark hover:bg-crux-green-tint focus-visible:rounded-full">{notice.action.label}</button>}
              <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-crux-text-secondary hover:bg-crux-bg-secondary focus-visible:rounded-full"><X aria-hidden size={16} /></button>
            </div>
          )}
        </div>

        <main className={cn("flex min-h-0 flex-1 flex-col", atHome && "overflow-y-auto overscroll-contain")}>
          {view !== "chat" ? (
            store === null ? <SignedOutView view={view} viewer={viewer} onSignIn={clearPending} />
              : view === "saved" ? <SavedView kept={kept} onOpen={openRef} onRemove={removeSaved} onCompare={() => openView("compare")} onChecklist={(project) => onKeep("checklist", project)} onCheck={newCheck} />
                : view === "compare" ? <CompareView kept={kept} picked={picked ?? kept.projects.slice(0, MAX_COMPARE).map((project) => project.id)} onPick={setPicked} onCheck={newCheck} />
                  : <ChecklistView kept={kept} store={store} project={checklistFor} onSelect={setChecklistFor} onOpen={openRef} onRemove={removeChecklist} onFailed={onNotKept} onCheck={newCheck} />
          ) : chatting ? (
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
            <div className="flex min-h-[26svh] flex-[1_0_auto] flex-col justify-end px-4 pb-8 sm:px-6">
              <HomeLine />
            </div>
          )}

          {view === "chat" && <div ref={dock} id="search" className={cn("relative z-10 mx-auto w-full max-w-[768px] shrink-0 px-4 sm:px-6", chatting && "bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))]")}>
            {chatting && (
              <>
                {nudge && (
                  <div role="note" className="ask-in relative mb-2 flex items-center gap-1 rounded-[var(--radius-card)] bg-crux-green-tint py-0.5 pl-4 pr-1 text-[14px] leading-5 text-crux-green-deep">
                    <p className="min-w-0 flex-1 py-2.5">
                      You’ve checked {visit.projects.length} projects.{" "}
                      <Link href={signInHref} onClick={() => { setPending({ action: "compare", projects: nudge }); dismissNudge(); }} className="-my-2 inline-block py-2 font-medium text-crux-green-dark underline underline-offset-4">Sign in to compare them</Link>
                    </p>
                    <button type="button" onClick={dismissNudge} aria-label="Dismiss" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/60 focus-visible:rounded-full"><X aria-hidden size={16} /></button>
                  </div>
                )}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-6 h-6 bg-gradient-to-t from-white to-transparent" />
                <div className="-mx-4 sm:-mx-6">
                  <div role="group" aria-label={subject ? `Questions about ${subject.project.name}` : "Suggested questions"} className="ask-scroll-x ask-fade-end flex min-h-11 gap-2 overflow-x-auto px-4 sm:px-6">
                    {subject && questions.map((question) => (
                      <button key={question} type="button" onClick={() => enter(() => thread.ask(question, subject))} className={cn(CHIP, "ask-in")}>
                        {QUESTIONS[question]}
                      </button>
                    ))}
                    {other && subject && (
                      <button type="button" onClick={() => onKeep("compare", other, refFrom(subject))} className={cn(CHIP, "ask-in")}>Compare with {other.name}</button>
                    )}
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
          </div>}

          {atHome && (
            <div className="mx-auto min-h-[44svh] w-full shrink-0 max-w-[768px] px-4 pb-10 pt-4 sm:px-6">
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
    </div>
  );
}
