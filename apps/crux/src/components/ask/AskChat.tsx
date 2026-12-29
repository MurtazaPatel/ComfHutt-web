"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { FeedbackSheet } from "@/components/fg1";
import { submitFeedback } from "@/components/free-grade/writes";
import { trackEvent, trackPageView } from "@/lib/fg1/analytics";
import { getFg1DataProvider } from "@/lib/fg1/provider";
import type { GradePayload } from "@/lib/fg1/types";
import type { ServerGradeResult } from "@/lib/fg1-server";
import { CHAT_HOME } from "@/config/ask";
import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import { nextQuestions } from "@/lib/ask/answers";
import { switchLanguage, tagOf, type LanguageTag } from "@/lib/ask/language";
import { loadSeenTexts } from "@/lib/ask/texts";
import { MAX_COMPARE } from "@/lib/ask/compare";
import type { HomeData } from "@/lib/ask/home";
import { takeHandoff } from "@/lib/ask/handoff";
import type { KeptStore } from "@/lib/ask/kept";
import { clearPending, setPending, takePending, type KeepAction, type Pending } from "@/lib/ask/pending";
import { refFrom, type ProjectRef } from "@/lib/ask/project-ref";
import { receiveQuotes, type Quote } from "@/lib/ask/quote";
import { needChoice } from "@/lib/ask/starts";
import { forgetVisit, getServerVisit, getVisit, recordProject, subscribeVisit } from "@/lib/ask/visit";
import type { TourPlace } from "@/lib/ask/tour";
import { usage } from "@/lib/ask/usage";
import { live as chatLive } from "@/lib/live/live";
import { useWords } from "@/lib/ask/words";
import { payloadResultShort } from "@/lib/fg1/result";
import { withReturn } from "@/lib/auth/return-path";
import { cn } from "@/lib/utils";
import { useComeBack, visitsOf } from "@/components/home/useComeBack";
import type { ChatRow, OldChat } from "@/lib/ask/chats";
import { AskAboutContext } from "./AskAbout";
import { announcement, ANSWER_MS, chipText, coarse, glide, last, LEAVE_MS, NOTICE_MS, rememberedSidebar, rememberSidebar, useIsoLayoutEffect, type Chip, type Notice } from "./chat-parts";
import { ChatDock } from "./ChatDock";
import { ChatHeader } from "./ChatHeader";
import { ChatHomeBelow } from "./ChatHomeBelow";
import { ChatOptions } from "./ChatList";
import { ChatNotice } from "./ChatNotice";
import { ChatThread } from "./ChatThread";
import { useEffort } from "./EffortMenu";
import { HomeLine } from "./HomeLine";
import { ChecklistView, CompareView, SavedView, SignedOutView } from "./KeptViews";
import { ProjectTools } from "./ProjectTools";
import type { ReplyActions, ReplyContext } from "./ReplyView";
import { DockedSidebar, SidebarDrawer, type SidebarProps } from "./Sidebar";
import { ChatOpening } from "./SavedChat";
import { LeaveWarning } from "./LeaveWarning";
import { OpenUsage } from "./UsageLink";
import { UsageView } from "./UsageView";
import { SignInPrompt } from "./SignInPrompt";
import { useNeed } from "./StartingPoints";
import { useAbout } from "./useAbout";
import { useAskThread } from "./useAskThread";
import { SavingContext, useChats } from "./useChats";
import { useGrades } from "./useGrades";
import { useHomeIndex } from "./useHomeIndex";
import { useKept } from "./useKept";
import { useNewerGrade } from "./useNewerGrade";
import { useOutcomes } from "./useOutcomes";
import { useSince } from "./useSince";
import { prefersReducedMotion, useThreadScroll } from "./useThreadScroll";
import { useVisibleViewport } from "./useVisibleViewport";
import { loadTour, useTour } from "./tour/useTour";
import { chatFromPath, chatPath, isAccountView, isOpenView, reportFromPath, viewFromPath, type AskView, type OwnView } from "./views";

/** Only for someone signed in, so nobody else downloads them. */
const AboutQuestions = dynamic(() => import("./AboutQuestions").then(({ AboutQuestions }) => AboutQuestions), { ssr: false });
const AboutInvite = dynamic(() => import("./AboutInvite").then(({ AboutInvite }) => AboutInvite), { ssr: false });
const AccountService = dynamic(() => import("@/components/auth/AccountService"), { ssr: false });
/** Only in the browser and only once an account is confirmed, so nothing of it is ever in the page the server sends. */
const AccountViews = dynamic(() => import("@/components/settings/AccountViews"), { ssr: false });

/** The first-time guide. It is downloaded only when it is about to be shown (see useTour). */
const AskTour = dynamic(loadTour, { ssr: false });

export { homeChips } from "./chat-parts";

export interface AskChatProps {
  /** Set on /p/[id]: the chat opens on this project, already in the server HTML. */
  initial?: { projectId: string; result: ServerGradeResult };
  /** Set on /ask/saved and the other screens. */
  initialView?: OwnView;
  /** Set on /ask/reports/<id>. */
  initialReport?: string;
  /** Set on /ask/chats/<id>. */
  initialChat?: string;
  /** ASK_TYPED_ENABLED. Changes only what the box invites; the grade does not depend on it. */
  typedQuestions?: boolean;
  /** Set on /ask: the names and starting points already in the server HTML. Null when they could not be read. */
  home?: HomeData | null;
}

export default function AskChat({ initial, initialView, initialReport, initialChat, typedQuestions = false, home = null }: AskChatProps) {
  const t = useWords();
  const provider = getFg1DataProvider();
  const [view, setView] = useState<AskView>(initialView ?? "chat");
  const [reportId, setReportId] = useState<string | null>(initialReport ?? null);
  /** The saved chat being opened, while `view` is "chats". */
  const [opening, setOpening] = useState<string | null>(initialChat ?? null);
  /** The chat whose name or deletion is being decided. */
  const [chatRow, setChatRow] = useState<ChatRow | null>(null);
  /** Something was asked here, so who is there is found out at once: the answer may belong in their account. */
  const [talked, setTalked] = useState(false);
  const [inChat, setInChat] = useState(Boolean(initial));
  const [text, setText] = useState("");
  const [playing, setPlaying] = useState(false);
  const [docked, setDocked] = useState(rememberedSidebar());
  const [drawer, setDrawer] = useState(false);
  const [prompt, setPrompt] = useState<Pending | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  /** Projects chosen to compare. Null until someone chooses: then the latest saved ones stand in. */
  const [picked, setPicked] = useState<string[] | null>(null);
  const [checklistFor, setChecklistFor] = useState<ProjectRef | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  /** The turn whose question is back in the box to be changed. */
  const [editing, setEditing] = useState<number | null>(null);
  /** "arrived": they came for it from the landing page, so it is brought into view. */
  const [claiming, setClaiming] = useState<boolean | "arrived">(false);
  /** They came from the landing page with something already asked, so nothing is put in their way. */
  const [cameWith, setCameWith] = useState(false);
  const need = useNeed();
  const effort = useEffort();
  const outcomes = useOutcomes();

  // Loaded at once when what they opened or tapped waits for it, and otherwise when the page is quiet.
  const { viewer, store, accountId, kept, place, signOut, service } = useKept(view !== "chat" || prompt !== null || talked);
  const { store: chats, list: chatList, saving, settled } = useChats(viewer, accountId);
  // What is left is read once it is certain who is there, and again when they come back to the tab.
  useEffect(() => {
    if (!typedQuestions || viewer === "checking") return;
    const leave = usage.connect(async () => (await settled())?.token() ?? null);
    const back = () => { if (!document.hidden) void usage.refresh(60_000); };
    document.addEventListener("visibilitychange", back);
    return () => { leave(); document.removeEventListener("visibilitychange", back); };
  }, [typedQuestions, viewer, accountId, settled]);
  // What was chosen under one account is never carried into another.
  const [owner, setOwner] = useState(accountId);
  if (accountId !== null && accountId !== owner) {
    setOwner(accountId);
    if (owner !== null) {
      setPicked(null);
      setChecklistFor(null);
    }
  }
  // Nothing that names what was kept stays on screen once it is not certain whose it is.
  const [had, setHad] = useState(false);
  if (had !== (store !== null)) {
    setHad(store !== null);
    if (had) setNotice(null);
    else setPrompt(null);
  }
  const visit = useSyncExternalStore(subscribeVisit, getVisit, getServerVisit);

  const shell = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLUListElement>(null);
  const dockTop = useRef<number | null>(null);
  const lookup = useRef(0);
  /** Changes that signing out now would lose. Null when nobody is being asked. */
  const [losing, setLosing] = useState<number | null>(null);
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
  const thread = useAskThread({ initial, onProject, live: typedQuestions, chats: settled });
  const { turns, openId, subject, busy, focus, loadProject, settle } = thread;
  const { store: aboutStore, about: aboutMe, showing, show } = useAbout(accountId, view === "chat" && !busy && prompt === null && text === "" && quote === null);
  const atHome = view === "chat" && !(inChat && turns.length > 0);
  const chatting = view === "chat" && !atHome;
  const lastReply = last(turns);
  const openReply = turns.find((turn) => turn.id === openId)?.reply;
  const replay = openReply?.type === "project" ? openReply.replay ?? 0 : 0;
  const { scroller, lastTurn, onScroll, away, jump } = useThreadScroll({ active: chatting, lastId: lastReply?.id ?? null, openId, replay, writing: lastReply?.reply.type === "agent" && lastReply.reply.phase === "working", long: lastReply?.reply.type === "agent" && lastReply.reply.phase === "working" && lastReply.reply.statements.some(({ section }) => section !== null && section !== "answer") });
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
    void loadProject(1, initial.projectId, "", false);
  }, [initial, loadProject]);

  const { matches, setMatches, chips, source, setSource, indexDown, setIndexDown, starts, listed } = useHomeIndex({ provider, home, atHome, typedQuestions, turnCount: turns.length });

  const [found, setNewer] = useNewerGrade(subject, turns, busy);
  // While another card plays its steps, what was found for the one before says nothing about it.
  const newer = found && openReply?.type === "project" && openReply.projectId === found.project.project_id ? found : null;

  // A project joins "This visit" once its result is on screen, whatever that result is.
  useEffect(() => {
    for (const { reply } of turns) {
      if (reply.type === "project" && reply.payload && (reply.stage === "graded" || reply.stage === "not_graded")) {
        recordProject({ ...refFrom(reply.payload), outcome: payloadResultShort(reply.payload, t) });
      }
    }
  }, [turns, t]);

  // Someone signed out: what was on screen for them goes.
  const onSignedOut = () => {
    thread.reset();
    forgetVisit();
    setText("");
    setQuote(null);
    setPicked(null);
    setChecklistFor(null);
    needChoice.set(null);
    setChatRow(null);
    setInChat(false);
    if (view === "chat") window.history.replaceState({}, "", CHAT_HOME);
  };
  const [since, setSince] = useSince({ turns, viewer, accountId, onSignedOut });
  const comeBack = useComeBack({ active: atHome, viewer, accountId, kept });

  const tourPlace: TourPlace = view !== "chat" ? "away" : atHome ? "home"
    : lastReply?.reply.type === "searching" ? "reading"
    : lastReply?.reply.type === "answer" ? "answer"
    : lastReply?.reply.type !== "project" ? "other"
    : lastReply.reply.stage === "loading" || lastReply.reply.stage === "grading" ? "reading"
    : lastReply.reply.stage === "graded" ? "grade"
    : lastReply.reply.stage === "failed" ? "failed" : "other";
  const letter = subject?.display_mode === "lettered" ? subject.grade_letter : null;
  const tour = useTour({
    place: tourPlace, lettered: letter !== null,
    // Untouched: nothing typed, opened, asked or carried in.
    calm: atHome && !cameWith && !talked && !drawer && text === "" && matches === null && !indexDown && quote === null && prompt === null && comeBack === null
      && visit.projects.length === 0 && chips.some((chip) => "row" in chip),
    beenHere: () => Boolean(visitsOf(viewer === "checking" ? "out" : viewer, accountId)?.get().length),
  });
  const answering = useSyncExternalStore(chatLive.subscribe, chatLive.get, chatLive.server).chat && typedQuestions;

  // Back and forward move between the first screen, the chat and the kept screens. All stay in memory.
  const onPopState = useEffectEvent((event: PopStateEvent) => {
    const saved = chatFromPath(window.location.pathname);
    // The saved chat of that address is still here.
    const here = saved !== null && saved === thread.chatId && turns.length > 0;
    const next = here ? "chat" : viewFromPath(window.location.pathname);
    if (!next) return; // Leaving the chat. The page that is arriving takes over.
    setOpening(saved);
    const chat = next === "chat" && (here || Boolean(event.state?.askChat) || window.location.pathname.startsWith("/p/"));
    if (!chat) settle();
    setView(next);
    setReportId(reportFromPath(window.location.pathname));
    if (next === "chat") setInChat(chat);
  });
  useEffect(() => {
    const listener = (event: PopStateEvent) => onPopState(event);
    window.addEventListener("popstate", listener);
    return () => window.removeEventListener("popstate", listener);
  }, []);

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
    setTalked(true);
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
    const { row, text: typed, top, quote: carried, claim } = arrived;
    if (row || typed || carried || claim) setCameWith(true);
    if (claim && typedQuestions) {
      setClaiming("arrived");
      return;
    }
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

  function openView(next: OwnView, report: string | null = null) {
    settle();
    setNotice(null); // It spoke about the screen being left, and would cover the next title.
    if (view !== next || report !== reportId) window.history.pushState({}, "", `${CHAT_HOME}/${next}${report ? `/${report}` : ""}`);
    setView(next);
    setReportId(report);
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

  /** A chat from the account takes the place of the one on screen, which is in the account too if it can be. */
  function openChat(id: string) {
    settle();
    setNotice(null);
    setEditing(null);
    setQuote(null);
    if (id === thread.chatId && turns.length > 0) {
      if (window.location.pathname !== chatPath(id)) window.history.pushState({ askChat: true }, "", chatPath(id));
      setView("chat");
      setInChat(true);
      return;
    }
    // Going back must lead to the chat that was here, or to the start, and never to another chat under its address.
    if (chatting) window.history.replaceState(thread.chatId ? { askChat: true } : {}, "", thread.chatId ? chatPath(thread.chatId) : CHAT_HOME);
    window.history.pushState({}, "", chatPath(id));
    setText("");
    setOpening(id);
    setView("chats");
  }
  function onChatOpened(chat: OldChat, grades: ReadonlyMap<string, GradePayload>) {
    // The keyboard follows from the title it was on. On a page that has just loaded it was nowhere yet, and stays there.
    const follow = document.activeElement?.hasAttribute("data-view-title");
    thread.openChat(chat, grades);
    window.history.replaceState({ askChat: true }, "", chatPath(chat.row.id));
    setOpening(null);
    setView("chat");
    setInChat(true);
    if (follow) requestAnimationFrame(() => scroller.current?.focus({ preventScroll: true }));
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
    if ("row" in chip) {
      enter(() => thread.openProject(chip.row));
      return;
    }
    if ("area" in chip) {
      enter(() => thread.send(chip.area));
      return;
    }
    const tag = chip.showcase;
    const response = await provider.surprise({ tag }).catch(() => null);
    const row = response?.data;
    if (row) enter(() => thread.openProject(row, { name: "chip_used", tag }, chipText(chip, t)));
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
    else if (!chatFromPath(window.location.pathname)) window.history.replaceState({ askChat: true }, "", `/p/${project.id}`);
    setView("chat");
    setInChat(true);
    thread.reopen(turn.id);
  };

  const forgetVisits = () => {
    visitsOf(viewer, accountId)?.forget();
    setNotice({ text: t.mine.forgotten });
  };

  const setDockedOpen = (open: boolean) => {
    rememberSidebar(open);
    setDocked(open);
  };

  const onNotKept = useCallback(() => setNotice({ text: t.notice.notKept }), [t]);

  async function finish(keeper: KeptStore, { action, projects }: Pending) {
    const [first] = projects;
    if (!first) return;
    if (action === "checklist") {
      setChecklistFor(first);
      openView("checklist");
      return;
    }
    if (!await keeper.save(projects)) {
      onNotKept();
      return;
    }
    if (action === "save") {
      trackEvent("project_saved", { project_id: first.id });
      // Said as it is: in the account only once the account has answered.
      const inAccount = await keeper.settled(ANSWER_MS);
      setNotice({ text: (inAccount ? t.notice.savedAccount : t.notice.saved)({ project: first.name }), action: { label: t.notice.seeSaved, run: () => openView("saved") } });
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
      ? project.name ? { text: t.notice.removed({ project: project.name }), action: { label: t.common.undo, run: () => void store.save([project]) } } : { text: t.notice.removedGone }
      : { text: t.notice.notKept }));
  }

  function removeChecklist(project: ProjectRef) {
    if (!store) return;
    const items = store.get().checklists[project.id]?.items ?? [];
    setChecklistFor(null);
    void store.removeChecklist(project.id).then((ok) => setNotice(ok
      ? project.name ? { text: t.notice.checklistDeleted({ project: project.name }), action: { label: t.common.undo, run: () => void store.putChecklist(project, items) } } : { text: t.notice.removedGone }
      : { text: t.notice.notKept }));
  }

  const { restored } = place;
  useEffect(() => {
    if (restored) void Promise.resolve().then(() => setNotice({ text: t.notice.checklistRestored({ project: restored }) }));
  }, [restored, t]);

  /** This device is emptied on the way out, but not of something the account does not have yet. */
  const leave = signOut && store ? async (options: { redirectUrl: string }, anyway = false) => {
    if (!anyway) {
      await store.settled(LEAVE_MS);
      const { unsent, refused } = store.place();
      if (unsent + refused > 0) {
        setDrawer(false);
        setLosing(unsent + refused);
        return false;
      }
    }
    const reopen = store.forget();
    try {
      return await signOut(options);
    } catch (error) {
      reopen();
      throw error;
    }
  } : null;

  /** Save, Compare or Checklist was tapped. Signed out, the tap is remembered and signing in is offered. */
  const onKeep = (action: KeepAction, ...projects: ProjectRef[]) => {
    const wanted: Pending = { action, projects };
    if (!store) {
      setPending(wanted);
      setPrompt(wanted);
    } else if (action === "save" && projects[0] && kept.projects.some((item) => item.id === projects[0]?.id)) removeSaved(projects[0]);
    else void finish(store, wanted);
  };

  // The records on screen come over together with the words, so nothing is left half in one language.
  const changeLanguage = (tag: LanguageTag) => switchLanguage(tag, loadSeenTexts).then(() => true, () => false);
  const onLanguage = async (tag: LanguageTag) => { if (!await changeLanguage(tag)) setNotice({ text: t.language.failed }); };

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
    onAsk: typedQuestions ? (question, project) => {
      const point = subject?.project.project_id === project.id ? subject.starting_points?.find(({ ask_crux }) => ask_crux === question) : undefined;
      if (point) visitsOf(viewer, accountId)?.discussed(project.id, point.id);
      enter(() => thread.send(question, { need, effort, about: project }), false, undefined, true);
    } : null,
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
    onGujarati: tagOf(t) === "en" ? () => void onLanguage("gu") : null,
    onQuestion: (question) => { if (about) enter(() => thread.ask(question, about), false, undefined, true); },
    onSearch: (query) => enter(() => thread.look(query), false, undefined, true),
    onSeeGrade: (id) => enter(() => thread.openProject({ id, n: nameOf(id) ?? t.chat.projectNumber({ id }) }), false, undefined, true),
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
  const showsHeading = openReply?.type === "project" && openReply.stage !== "loading";
  const projectId = subject?.project.project_id;
  const here = view === "chats" && opening ? chatPath(opening) : view !== "chat" ? `${CHAT_HOME}/${view}${reportId ? `/${reportId}` : ""}` : chatting && projectId ? `/p/${projectId}` : CHAT_HOME;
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
  const changedHere = since && since.owner === accountId && since.payload.project.project_id === projectId ? { ...since, payload: subject ?? since.payload } : null;
  const nudge = visit.nudge === "showing" && viewer === "out" && subject && newest && before ? [before, newest] : null;
  const other = subject && !nudge ? visit.projects.find((project) => project.id !== projectId) : undefined;

  const invitation = aboutStore && aboutMe && showing === "invitation" && <AboutInvite store={aboutStore} onOpen={() => show("questions")} onClose={() => show(null)} className={chatting ? "mb-2" : "absolute inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 mx-auto max-w-[640px] border border-crux-border shadow-[var(--shadow-premium-md)]"} />;

  const sidebar: SidebarProps = {
    view, viewer, kept, outcomes, signInHref, visit: visit.projects,
    openId: chatting ? projectId : undefined,
    chats: viewer === "in" && chatList.status === "ready" ? chatList : null,
    openChatId: view === "chats" ? opening : chatting ? thread.chatId : null,
    onChat: openChat,
    onChatOptions: setChatRow,
    onMoreChats: async () => await chats?.more() ?? false,
    onNewCheck: newCheck,
    onProject: openRef,
    onView: (next) => openView(next),
    onTour: () => tour.again(goHome),
    onSignIn: clearPending,
    signOut: leave,
    onLanguage,
  };

  return (
    <AskAboutContext value={typedQuestions ? attach : null}>
    <SavingContext value={saving}>
    <OpenUsage value={typedQuestions ? () => openView("usage") : null}>
    <div ref={shell} lang={t.language.tag} className="ask-shell fixed inset-x-0 top-[var(--ask-top,0px)] z-40 flex h-[var(--ask-height,100dvh)] bg-white">
      {/* Beside the chat, never around it: it can arrive or leave while an answer is being written. */}
      {service && <AccountService {...service} />}
      <DockedSidebar {...sidebar} open={docked} onHide={() => setDockedOpen(false)} />
      <SidebarDrawer {...sidebar} open={drawer} onClose={() => setDrawer(false)} />
      <SignInPrompt pending={viewer === "out" ? prompt : null} returnTo={here} onClose={() => { setPrompt(null); clearPending(); }} />
      <ChatOptions
        row={store ? chatRow : null}
        onClose={() => setChatRow(null)}
        onRename={async (row, title) => {
          const ok = await chats?.rename(row.id, title) ?? false;
          if (ok) setChatRow(null);
          return ok;
        }}
        onRemove={async (row) => {
          const ok = await chats?.remove(row.id) ?? false;
          if (ok) {
            setChatRow(null);
            void aboutStore?.refresh(); // What was learned from it is deleted with it.
            if (row.id === thread.chatId || row.id === opening) newCheck();
            setNotice({ text: t.chats.removed });
          }
          return ok;
        }}
      />
      {aboutStore && aboutMe && showing === "questions" && (
        <AboutQuestions store={aboutStore} about={aboutMe} onClose={(how) => {
          // Closed without a word is not a no: the small line stays, once.
          show(how === "closed" ? "invitation" : null);
          if (how === "saved") setNotice({ text: t.about.saved, action: { label: t.about.see, run: () => openView("settings") } });
        }} />
      )}
      <LeaveWarning unsent={losing} onStay={() => setLosing(null)} onLeave={() => { setLosing(null); void leave?.({ redirectUrl: CHAT_HOME }, true); }} />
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
          onLanguage={onLanguage}
        >
          <FeedbackSheet
            page={view === "chats" ? `${CHAT_HOME}/chats` : here}
            projectId={projectId}
            isGrading={playing}
            triggerWrapperClassName="contents"
            className="rounded-full! bg-transparent! shadow-none! text-crux-text-secondary!"
            onSubmit={submitFeedback}
            onOpen={() => trackEvent("feedback_opened", { project_id: projectId })}
            onSent={() => trackEvent("feedback_sent", { project_id: projectId })}
          />
        </ChatHeader>

        <ChatNotice notice={notice} onClose={() => setNotice(null)} />

        {/* Over the page and not in it, so nothing on it moves when this comes. */}
        {atHome && !tour.step && invitation}
        <main className={cn("flex min-h-0 flex-1 flex-col", atHome && "overflow-y-auto overscroll-contain")}>
          {view !== "chat" ? (
            isOpenView(view) ? <UsageView viewer={viewer} signInHref={signInHref} onSignIn={clearPending} />
              : store === null ? <SignedOutView view={view} path={here} viewer={viewer} onSignIn={clearPending} />
              : view === "chats" ? (chats && opening && <ChatOpening key={`${accountId}:${opening}`} store={chats} id={opening} onOpened={onChatOpened} onNew={newCheck} />)
              : isAccountView(view) ? (accountId && (
                <AccountViews
                  key={accountId}
                  view={view}
                  reportId={reportId}
                  accountId={accountId}
                  onReport={(id) => openView("reports", id)}
                  onSearch={(query) => enter(() => thread.look(query))}
                  onSaved={() => openView("saved")}
                  onCheck={newCheck}
                  signOut={leave}
                  chats={chats}
                  chatList={chatList}
                  onChatsRemoved={() => { void aboutStore?.refresh(); thread.reset(); setNotice({ text: t.chats.removedAll }); }}
                  onForgetVisits={forgetVisits}
                  onLanguage={onLanguage}
                />
              ))
              : view === "saved" ? <SavedView kept={kept} place={place} onOpen={openRef} onRemove={removeSaved} onCompare={() => openView("compare")} onChecklist={(project) => onKeep("checklist", project)} onCheck={newCheck} />
                : view === "compare" ? <CompareView kept={kept} place={place} picked={picked ?? kept.projects.slice(0, MAX_COMPARE).map((project) => project.id)} onPick={setPicked} onCheck={newCheck} />
                  : <ChecklistView kept={kept} place={place} store={store} project={checklistFor} onSelect={setChecklistFor} onOpen={openRef} onRemove={removeChecklist} onFailed={onNotKept} onCheck={newCheck} />
          ) : chatting ? (
            <ChatThread
              turns={turns}
              showsHeading={showsHeading}
              scroller={scroller}
              onScroll={onScroll}
              lastTurn={lastTurn}
              lastReply={lastReply}
              openId={openId}
              hasSubject={subject !== null}
              context={context}
              actions={actions}
              onNew={newCheck}
              away={away}
              jump={jump}
            />
          ) : (
            <div className="flex min-h-[26svh] shrink-0 flex-col justify-end px-4 pb-8 sm:px-6">
              <HomeLine />
            </div>
          )}

          {view === "chat" && (
            <ChatDock
              dockRef={dock}
              chatting={chatting}
              typedQuestions={typedQuestions}
              nudge={nudge}
              visit={visit.projects}
              signInHref={signInHref}
              invitation={invitation}
              changedHere={changedHere}
              onDismissSince={() => setSince(null)}
              focus={focus}
              choices={choices}
              setFocus={thread.setFocus}
              onSay={actions.onSay}
              about={about}
              subject={subject}
              questions={questions}
              onWhereToStart={showStarts}
              onAsk={(question, about) => enter(() => thread.ask(question, about), false, undefined, true)}
              other={other}
              onKeep={onKeep}
              inputRef={input}
              text={text}
              onType={onType}
              onSend={onSend}
              busy={busy}
              onStop={thread.stop}
              matches={matches}
              picker={picker}
              quote={quote}
              onRemoveQuote={() => { setQuote(null); input.current?.focus(); }}
              onCancelEdit={editing !== null ? cancelEdit : undefined}
            />
          )}

          {atHome && (
            <ChatHomeBelow
              matches={matches}
              chips={chips}
              onChip={onChip}
              picker={picker}
              onPick={actions.onPick}
              inputRef={input}
              indexDown={indexDown}
              source={source}
              typedQuestions={typedQuestions}
              claimable={claimable}
              claiming={claiming}
              onClaim={() => setClaiming(true)}
              onCheckClaims={actions.onCheckClaims}
              starts={starts}
              onSend={(question, about) => enter(() => thread.send(question, { need, effort, about }))}
              comeBack={comeBack}
              viewer={viewer}
              accountId={accountId}
              kept={kept}
              place={place}
              store={store}
              onOpen={openRef}
              onKeep={onKeep}
              onCompare={(ids) => { setPicked(ids); openView("compare"); }}
              onSaved={() => openView("saved")}
              onForget={forgetVisits}
              onFailed={onNotKept}
              onTour={() => tour.again(goHome)}
            />
          )}
        </main>
        <p className="sr-only" role="status" aria-live="polite">
          {chatting ? announcement(lastReply, t) : matches === null ? "" : t.home.matches({ count: matches.length })}
        </p>
      </div>
      {tour.step && (
        <AskTour
          step={tour.step}
          letter={letter}
          answered={lastReply?.reply.type === "answer"}
          onStep={tour.setStep}
          onReturn={() => enter(() => {})}
          onHome={goHome}
          onEnd={(write) => { tour.setStep(null); if (write || !coarse()) input.current?.focus({ preventScroll: true }); }}
          onSay={answering ? actions.onSay : null}
          onLanguage={changeLanguage}
        />
      )}
    </div>
    </OpenUsage>
    </SavingContext>
    </AskAboutContext>
  );
}
