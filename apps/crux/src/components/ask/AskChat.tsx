"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowDown, ArrowRight, ClipboardCheck, X } from "lucide-react";
import { FeedbackSheet } from "@/components/fg1";
import { submitFeedback } from "@/components/free-grade/writes";
import { trackEvent, trackPageView } from "@/lib/fg1/analytics";
import { getFg1DataProvider, type DataSource } from "@/lib/fg1/provider";
import { getVisibleChips, type ShowcaseChipId } from "@/lib/fg1/search";
import type { GradePayload, PublicIndexRow } from "@/lib/fg1/types";
import type { ServerGradeResult } from "@/lib/fg1-server";
import { CHAT_HOME } from "@/config/ask";
import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import { nextQuestions, QUESTIONS } from "@/lib/ask/answers";
import { MAX_COMPARE } from "@/lib/ask/compare";
import { readGrade } from "@/lib/ask/grades";
import type { HomeData } from "@/lib/ask/home";
import { takeHandoff } from "@/lib/ask/handoff";
import { topAreas } from "@/lib/ask/intent";
import type { KeptStore } from "@/lib/ask/kept";
import { clearPending, setPending, takePending, type KeepAction, type Pending } from "@/lib/ask/pending";
import { refFrom, type ProjectRef } from "@/lib/ask/project-ref";
import { receiveQuotes, type Quote } from "@/lib/ask/quote";
import { homeStarts, leadAndRest, type HomeStart } from "@/lib/ask/starts";
import { dismissNudge, getServerVisit, getVisit, recordProject, subscribeVisit } from "@/lib/ask/visit";
import { withReturn } from "@/lib/auth/return-path";
import { cn } from "@/lib/utils";
import { AskAboutContext } from "./AskAbout";
import { failureText } from "./AgentAnswer";
import { ChatHeader } from "./ChatHeader";
import { ClaimBox } from "./ClaimCheck";
import { Composer } from "./Composer";
import { EffortMenu, useEffort } from "./EffortMenu";
import { FocusMenu } from "./FocusMenu";
import { HomeLine } from "./HomeLine";
import { ChecklistView, CompareView, SavedView, SignedOutView } from "./KeptViews";
import { ProjectPicker } from "./ProjectPicker";
import { ProjectTools } from "./ProjectTools";
import { outcome, ReplyView, type ReplyActions, type ReplyContext } from "./ReplyView";
import { DockedSidebar, SidebarDrawer, type SidebarProps } from "./Sidebar";
import { SignInPrompt } from "./SignInPrompt";
import { Tone, useNeed } from "./StartingPoints";
import { useAskThread, type Turn } from "./useAskThread";
import { useGrades } from "./useGrades";
import { useKept } from "./useKept";
import { useOutcomes } from "./useOutcomes";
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

type Chip = { label: string; row?: Pick<PublicIndexRow, "id" | "n">; showcase?: ShowcaseChipId; area?: string };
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
    case "agent":
      if (reply.phase === "working") return reply.statements.length + reply.claims.length > 0 && !reply.stepIsNews ? "" : reply.steps.at(-1) ?? "Asking CRUX";
      if (reply.phase === "stopped") return "Stopped.";
      return reply.failure ? failureText(reply.failure.kind, reply.failure.retryAfterS, reply.statements.length > 0) : reply.notice ?? "Answer finished.";
    case "answer": return [reply.answer.lead.text, `${reply.answer.points.length} points follow.`].join(" ");
  }
}

const last = (turns: Turn[]): Turn | undefined => turns.at(-1);
const coarse = () => window.matchMedia("(pointer: coarse)").matches;

export interface AskChatProps {
  /** Set on /p/[id]: the chat opens on this project, already in the server HTML. */
  initial?: { projectId: string; result: ServerGradeResult };
  /** Set on /ask/saved and the other kept screens. */
  initialView?: KeptView;
  /** ASK_TYPED_ENABLED. Changes only what the box invites; the grade does not depend on it. */
  typedQuestions?: boolean;
  /** Set on /ask: the names and starting points already in the server HTML. Null when they could not be read. */
  home?: HomeData | null;
}

export default function AskChat({ initial, initialView, typedQuestions = false, home = null }: AskChatProps) {
  const provider = getFg1DataProvider();
  const [view, setView] = useState<AskView>(initialView ?? "chat");
  const [inChat, setInChat] = useState(Boolean(initial));
  const [text, setText] = useState("");
  const [matches, setMatches] = useState<PublicIndexRow[] | null>(null);
  const [chips, setChips] = useState<Chip[]>(() => (home?.projects ?? []).map(({ id, name, label }) => ({ label, row: { id, n: name } })));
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
  const [quote, setQuote] = useState<Quote | null>(null);
  /** The turn whose question is back in the box to be changed. */
  const [editing, setEditing] = useState<number | null>(null);
  const [starts, setStarts] = useState<HomeStart[]>(home?.starts ?? []);
  const [claiming, setClaiming] = useState(false);
  const [listed, setListed] = useState<PublicIndexRow[]>([]);
  /** A newer grade than the one on the open card, found while it was open. */
  const [newer, setNewer] = useState<GradePayload | null>(null);
  const need = useNeed();
  const effort = useEffort();
  const outcomes = useOutcomes();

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
  const thread = useAskThread({ initial, onProject, live: typedQuestions });
  const { turns, openId, subject, busy, focus, loadProject, settle } = thread;
  const atHome = view === "chat" && !(inChat && turns.length > 0);
  const chatting = view === "chat" && !atHome;
  const lastReply = last(turns);
  const lastStage = lastReply?.reply.type === "project" ? lastReply.reply.stage : null;
  const { scroller, lastTurn, onScroll, away, jump } = useThreadScroll({ active: chatting, lastId: lastReply?.id ?? null, openId, lastStage, writing: lastReply?.reply.type === "agent" && lastReply.reply.phase === "working" });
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
      // Already in the page, so they are not read a second time.
      if (!typedQuestions || home?.starts.length) return;
      // Real places to start, from the graded launch projects. One that cannot be read is simply not suggested.
      const graded = LAUNCH_PROJECTS.filter(({ id }) => index.data.rows.some((row) => row.id === id && row.m !== "not_graded"));
      void Promise.allSettled(graded.map(({ id }) => readGrade(id))).then((grades) => {
        if (!cancelled) setStarts(homeStarts(grades.flatMap((grade) => (grade.status === "fulfilled" && !grade.value.offline ? [grade.value.payload] : []))));
      });
    }).catch(() => {
      if (!cancelled) setIndexDown(true);
    });
    return () => { cancelled = true; };
  }, [atHome, home, provider, typedQuestions]);

  // Names for projects an answer mentions, and for the menu that changes the project.
  useEffect(() => {
    let cancelled = false;
    provider.getIndex().then((index) => { if (!cancelled) setListed(index.data.rows); }).catch(() => {});
    return () => { cancelled = true; };
  }, [provider, turns.length]);

  // The page can be older than the grade. Look when it opens, when the reader comes back to it, and after each answer.
  const openGrade = subject?.methodology.grade_id;
  const openGradedAt = subject?.graded_at;
  const openProject = subject?.project.project_id;
  const answered = last(turns)?.reply.type === "agent" && !busy ? last(turns)?.id : null;
  useEffect(() => {
    if (!openProject || !openGrade || !openGradedAt) return;
    let gone = false;
    const look = () => {
      if (document.hidden) return;
      readGrade(openProject).then(({ payload, offline }) => {
        const later = !offline && payload.methodology.grade_id !== openGrade && payload.graded_at >= openGradedAt;
        if (!gone) setNewer(later ? payload : null);
      }).catch(() => {}); // Only a look: the grade on screen stays, with its date.
    };
    look();
    document.addEventListener("visibilitychange", look);
    return () => { gone = true; document.removeEventListener("visibilitychange", look); };
  }, [openProject, openGrade, openGradedAt, answered]);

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
  function enter(action: () => void, focusInput = false, from?: number, keepText = false) {
    if (!chatting) {
      dockTop.current = from ?? dock.current?.getBoundingClientRect().top ?? null;
      window.history.pushState({ askChat: true }, "", CHAT_HOME);
      setView("chat");
      setInChat(true);
    }
    setNotice(null);
    // A question being written stays when something else is tapped. On the first screen the box holds a search.
    if (!keepText || !chatting) setText("");
    setEditing(null);
    setClaiming(false);
    setMatches(null);
    lookup.current += 1;
    // On a phone the keyboard would hide the reply; on a desktop the buyer keeps typing.
    if (coarse()) input.current?.blur();
    else if (focusInput) input.current?.focus();
    action();
  }

  // Arriving from the landing page: the box carries on from where it stood, with what was typed in it.
  useIsoLayoutEffect(() => {
    const arrived = takeHandoff();
    if (!arrived) return;
    const { row, text: typed, top, quote: carried } = arrived;
    if (carried && typedQuestions) {
      setQuote(carried);
      input.current?.focus({ preventScroll: true });
    } else if (row) enter(() => thread.openProject(row), true, top);
    else if (typed) enter(() => thread.send(typed), true, top);
    else {
      glide(dock.current, top ?? null);
      if (!coarse()) input.current?.focus({ preventScroll: true });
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
    if (!message) return;
    const changed = editing;
    const about = quote;
    setQuote(null);
    enter(() => (changed === null ? thread.send(message, { quote: about, need, effort }) : thread.revise(changed, message, about, effort)), true);
  }

  /** Something on the page is put beside the box. The reader still writes the question, and nothing is sent. */
  function attach(next: Quote) {
    setQuote(next);
    if (view !== "chat") {
      window.history.pushState({ askChat: inChat && turns.length > 0 }, "", CHAT_HOME);
      setView("chat");
    }
    // At once, so a phone opens its keyboard; and again once the box is there, when it was not.
    input.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
  }
  const attachNow = useRef(attach);
  useEffect(() => { attachNow.current = attach; });
  useEffect(() => (typedQuestions ? receiveQuotes((next) => attachNow.current(next)) : undefined), [typedQuestions]);

  const cancelEdit = () => {
    setEditing(null);
    setQuote(null);
    setText("");
    input.current?.focus();
  };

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
    setQuote(null);
    setEditing(null);
    setClaiming(false);
  };
  const newCheck = () => {
    goHome();
    thread.reset();
    if (atHome && !coarse()) input.current?.focus();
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
      if (!coarse()) input.current?.focus();
      thread.retry(turn);
    },
    onReopen: thread.reopen,
    onGradingDone: thread.gradingDone,
    onPlayingChange: setPlaying,
    tools: (project, only) => <ProjectTools project={visit.projects.find((item) => item.id === project.id) ?? project} kept={kept} onKeep={onKeep} only={only} />,
    onAsk: typedQuestions ? (question, project) => enter(() => thread.send(question, { need, effort, about: project }), false, undefined, true) : null,
    onCheckClaims: (message, project) => enter(() => thread.checkClaims(message, project, effort), false, undefined, true),
    onUpdate: (id) => { if (newer) { thread.refresh(id, newer); setNewer(null); } },
    onEdit: (turn) => {
      if (turn.reply.type !== "agent") return;
      setEditing(turn.id);
      setQuote(turn.reply.ask.quote);
      setText(turn.reply.ask.message);
      input.current?.focus();
    },
    onSay: (message) => enter(() => thread.send(message, { need, effort }), false, undefined, true),
    onQuestion: (question) => { if (about) enter(() => thread.ask(question, about), false, undefined, true); },
    onSearch: (query) => enter(() => thread.look(query), false, undefined, true),
    onSeeGrade: (id) => enter(() => thread.openProject({ id, n: nameOf(id) ?? `Project ${id}` }), false, undefined, true),
  };

  const nameOf = (id: string): string | null => (id === subject?.project.project_id ? subject.project.name : listed.find((row) => row.id === id)?.n) ?? null;
  // The conversation can be about a project whose card is not open. Its record is then read for the ready answers.
  const elsewhere = typedQuestions && focus && focus.id !== subject?.project.project_id ? focus.id : null;
  const { grade } = useGrades(elsewhere ? [elsewhere] : []);
  const focused = elsewhere ? grade(elsewhere) : null;
  const about = focused ? (focused.status === "ready" ? focused.payload : null) : subject;
  const aboutId = about?.project.project_id;
  const asked = turns.flatMap(({ reply }) => (reply.type === "answer" && reply.answer.projectId === aboutId && reply.answer.question !== "check" ? [reply.answer.question] : []));
  const questions = about ? nextQuestions(about, asked) : [];
  const choices = [
    ...visit.projects.map(({ id, name }) => ({ id, name })),
    ...LAUNCH_PROJECTS.flatMap(({ id }) => { const row = listed.find((item) => item.id === id); return row ? [{ id, name: row.n }] : []; }),
  ].filter((item, index, list) => item.id !== focus?.id && list.findIndex(({ id }) => id === item.id) === index).slice(0, 8);
  const context: Omit<ReplyContext, "latest"> = {
    payload: about, openProjectId: subject?.project.project_id ?? null, nameOf, updated: newer !== null,
    gradeIdOf: (id) => (id === subject?.project.project_id ? subject.methodology.grade_id : null),
  };
  const openReply = turns.find((turn) => turn.id === openId)?.reply;
  const showsHeading = openReply?.type === "project" && openReply.stage !== "loading" && openReply.stage !== "grading";
  const projectId = subject?.project.project_id;
  const here = view !== "chat" ? `${CHAT_HOME}/${view}` : chatting && projectId ? `/p/${projectId}` : CHAT_HOME;
  const signInHref = withReturn("/signin", here);
  const claimable = listed.length > 0
    ? LAUNCH_PROJECTS.flatMap(({ id }) => { const row = listed.find((item) => item.id === id); return row ? [{ id, name: row.n }] : []; })
    : (home?.projects ?? []).map(({ id, name }) => ({ id, name }));
  const showStarts = () => {
    const section = shell.current?.querySelector<HTMLElement>("#where-to-start");
    section?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    section?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  };
  const [newest, before] = visit.projects;
  const nudge = visit.nudge === "showing" && viewer === "out" && subject && newest && before ? [before, newest] : null;
  const other = subject && !nudge ? visit.projects.find((project) => project.id !== projectId) : undefined;
  const chatLabel = typedQuestions ? "Ask a question or type another project" : "Type another project, builder or area";
  // The full label wraps on a small phone, so the box shows a shorter one.
  const chatPlaceholder = typedQuestions ? "Ask a question" : "Type another project";

  const sidebar: SidebarProps = {
    view, viewer, kept, outcomes, signInHref, visit: visit.projects,
    openId: chatting ? projectId : undefined,
    onNewCheck: newCheck,
    onProject: openRef,
    onView: openView,
    onSignIn: clearPending,
  };

  return (
    <AskAboutContext value={typedQuestions ? attach : null}>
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
                          {turn.reply.type === "agent" && turn.reply.ask.mode === "check_claims" && <p className="mb-1.5 text-[13px] leading-5 text-crux-text-secondary">What you were told</p>}
                          {turn.reply.type === "agent" && turn.reply.ask.quote && (
                            <p className="ask-in mb-1.5 line-clamp-3 max-w-[85%] break-words border-l-2 border-crux-green pl-3 text-[14px] leading-5 text-crux-text-secondary sm:max-w-[70%]"><span className="sr-only">About: </span>{turn.reply.ask.quote.text}</p>
                          )}
                          <p className="ask-in max-w-[85%] whitespace-pre-wrap break-words rounded-3xl bg-crux-green-tint px-5 py-2.5 text-[16px] leading-6 text-crux-green-deep sm:max-w-[70%]">
                            <span className="sr-only">You: </span>{turn.said}
                          </p>
                        </div>
                      )}
                      <div className="min-w-0 break-words">
                        <span className="sr-only">CRUX: </span>
                        <ReplyView turn={turn} open={turn.id === openId} hasSubject={subject !== null} context={{ ...context, latest: turn === lastReply }} actions={actions} />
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
                  aria-label="Jump to latest"
                  title="Jump to latest"
                  className="ask-in absolute inset-x-0 bottom-4 mx-auto flex h-11 w-11 touch-manipulation items-center justify-center rounded-full border border-crux-border bg-white text-crux-text-primary shadow-[var(--shadow-premium-md)] hover:bg-crux-green-tint focus-visible:rounded-full"
                >
                  <ArrowDown aria-hidden size={18} />
                </button>
              )}
            </div>
          ) : (
            <div className="flex min-h-[26svh] shrink-0 flex-col justify-end px-4 pb-8 sm:px-6">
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
                <div className="-mx-4 flex min-h-11 items-start gap-2 pl-4 sm:-mx-6 sm:pl-6">
                  {typedQuestions && (
                    <FocusMenu
                      current={focus && { id: focus.id, name: focus.name }}
                      others={choices}
                      onSwitch={(item) => { thread.setFocus({ builder: null, area: null, ...item }); input.current?.focus(); }}
                      onCompare={(item) => { if (focus) actions.onSay(`Compare ${focus.name} with ${item.name}`); }}
                    />
                  )}
                  <div role="group" aria-label={about ? `Questions about ${about.project.name}` : "Suggested questions"} className="ask-scroll-x ask-fade-end flex min-h-11 min-w-0 flex-1 gap-2 overflow-x-auto pr-4 sm:pr-6">
                    {typedQuestions && subject && about === subject && (subject.starting_points?.length ?? 0) > 0 && (
                      <button type="button" onClick={showStarts} className={cn(CHIP, "ask-in")}>Where to start</button>
                    )}
                    {about && questions.map((question) => (
                      <button key={question} type="button" onClick={() => enter(() => thread.ask(question, about), false, undefined, true)} className={cn(CHIP, "ask-in")}>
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
                quote={quote}
                extra={typedQuestions ? <EffortMenu className={chatting ? undefined : "max-sm:hidden"} /> : undefined}
                onRemoveQuote={() => { setQuote(null); input.current?.focus(); }}
                onCancelEdit={editing !== null ? cancelEdit : undefined}
                label={quote ? "Ask about this" : chatting ? chatLabel : HOME_LABEL}
                placeholder={quote ? "Ask about this" : chatting ? chatPlaceholder : HOME_LABEL}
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
              {typedQuestions && matches === null && !indexDown && claimable.length > 0 && (
                <div className="mx-auto mt-6 max-w-[640px]">
                  {claiming ? <ClaimBox projects={claimable} onCheck={actions.onCheckClaims} className="ask-in" /> : (
                    <button type="button" onClick={() => setClaiming(true)} className="ask-in flex min-h-14 w-full touch-manipulation items-center gap-3.5 rounded-[var(--radius-panel)] border border-crux-border bg-white px-5 py-3 text-left transition-colors duration-150 hover:border-crux-green-mid hover:bg-crux-green-tint motion-reduce:transition-none">
                      <ClipboardCheck aria-hidden size={20} className="shrink-0 text-crux-green-dark" />
                      <span className="min-w-0 flex-1 text-[15px] leading-6 text-crux-text-primary"><strong className="font-semibold">Check what they told you.</strong> Paste the builder’s or broker’s message.</span>
                      <ArrowRight aria-hidden size={18} className="shrink-0 text-crux-green-dark" />
                    </button>
                  )}
                  {starts.length > 0 && (
                    <section aria-labelledby="home-starts" className="ask-in mt-7">
                      <h2 id="home-starts" className="text-[15px] font-semibold text-crux-text-primary">Or start with something CRUX noticed</h2>
                      <ul className="mt-3 space-y-3">
                        {starts.map(({ projectId, projectName, point }) => (
                          <li key={projectId}>
                            <button type="button" onClick={() => enter(() => thread.send(point.ask_crux, { need, effort, about: { id: projectId, name: projectName } }))} className="w-full touch-manipulation rounded-[var(--radius-card)] border border-crux-border bg-white p-4 text-left transition-colors duration-150 hover:border-crux-green-mid hover:bg-crux-green-tint motion-reduce:transition-none sm:p-5">
                              <Tone tone={point.tone} about={projectName} />
                              <span className="mt-2 block text-[16px] font-semibold leading-6 text-crux-text-primary">{leadAndRest(point.saw)[0]}</span>
                              <span className="mt-1.5 flex items-center gap-2 text-[14px] font-medium leading-5 text-crux-green-dark">{point.ask_crux}<ArrowRight aria-hidden size={15} className="shrink-0" /></span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </div>
              )}
              {/* Last in, so nothing above can push it down after it has been seen. */}
              {(chips.length > 0 || matches !== null || indexDown) && <div className="mt-6 space-y-2 text-center text-[13px] leading-5 text-crux-text-secondary">
                {indexDown
                  ? <p>The project service is unavailable right now. Try again shortly; no grade has been guessed.</p>
                  : <p>Free, no sign-in. CRUX reads stored GujRERA records for Ahmedabad.</p>}
                {source === "fixture" && <p>Development fixture data.</p>}
              </div>}
            </div>
          )}
        </main>
        <p className="sr-only" role="status" aria-live="polite">
          {chatting ? announcement(lastReply) : matches === null ? "" : `${matches.length} matching projects.`}
        </p>
      </div>
    </div>
    </AskAboutContext>
  );
}
