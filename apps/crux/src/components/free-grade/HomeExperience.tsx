"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Building2, Dices, MapPin, Search, WifiOff } from "lucide-react";
import {
  FeedbackSheet,
  GradeView,
  GradingPanel,
  NotGradedView,
  NotifyForm,
  ShareButtons,
  WaitlistForm,
  type CityVote,
} from "@/components/fg1";
import { useAccountSignature } from "@/hooks/useAccountSignature";
import { getFg1DataProvider, type DataSource } from "@/lib/fg1/provider";
import { trackEvent, trackPageView } from "@/lib/fg1/analytics";
import type { ShowcaseChipId } from "@/lib/fg1/search";
import { payloadResult } from "@/lib/fg1/result";
import { en } from "@/lib/ask/words/en";
import type { GradePayload, PublicIndexRow, ShowcaseTag } from "@/lib/fg1/types";
import { submitFeedback, submitNotify, submitWaitlist } from "./writes";

const PLACEHOLDERS = ["Try an area, like Shela", "Try a builder name", "Try a project name"];
const CHIPS: { id: ShowcaseChipId; tag: ShowcaseTag; label: string }[] = [
  { id: "top_grade", tag: "top_grade", label: "A top-graded tower" },
  { id: "behind_schedule", tag: "behind_schedule", label: "Past the RERA completion date" },
  { id: "good_price", tag: "good_price", label: "A great price for the area" },
  { id: "near_metro", tag: "near_metro", label: "Near a metro station" },
];

type Phase = "idle" | "loading" | "grading" | "complete" | "not_graded" | "error";

function resultMode(row: PublicIndexRow) {
  if (row.m === "lettered") return row.g ? `Grade ${row.g}` : "Letter grade";
  if (row.m === "scorecard") return "Scorecard";
  return "Not graded yet";
}

export default function HomeExperience() {
  const isSignedIn = Boolean(useAccountSignature());
  const provider = getFg1DataProvider();
  const [query, setQuery] = useState("");
  const [placeholder, setPlaceholder] = useState(0);
  const [results, setResults] = useState<PublicIndexRow[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [chips, setChips] = useState<ShowcaseChipId[]>([]);
  const [leaderboard, setLeaderboard] = useState<CityVote[]>([]);
  const [coverage, setCoverage] = useState<number | null>(null);
  const [source, setSource] = useState<DataSource>("api");
  const [indexError, setIndexError] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [payload, setPayload] = useState<GradePayload | null>(null);
  const [selectedName, setSelectedName] = useState("");
  const [playing, setPlaying] = useState(false);
  const searchSequence = useRef(0);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noResultTracked = useRef("");
  const gradeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    trackPageView();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const timer = setInterval(() => setPlaceholder((value) => (value + 1) % PLACEHOLDERS.length), 3500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const index = await provider.getIndex();
        if (cancelled) return;
        setSource(index.source);
        if (index.offline) trackEvent("offline_mode");
        setChips(CHIPS.filter((chip) => index.data.rows.some((row) => row.m !== "not_graded" && row.t.includes(chip.tag))).map((chip) => chip.id));
        const rows = index.data.rows;
        setCoverage(rows.length > 0 ? rows.length : null);
      } catch {
        if (!cancelled) setIndexError(true);
      }
    }
    async function loadCities() {
      try {
        const cities = await provider.getCityCounts();
        if (!cancelled) setLeaderboard(cities);
      } catch {
        // The waitlist remains usable; an unavailable leaderboard is not fabricated.
      }
    }
    void load();
    void loadCities();
    const citiesTimer = setInterval(() => void loadCities(), 60_000);
    return () => { cancelled = true; clearInterval(citiesTimer); };
  }, [provider]);

  useEffect(() => {
    const onBack = (event: PopStateEvent) => {
      if (!event.state?.fg1Grade) {
        setPhase("idle");
        setPayload(null);
        setSelectedName("");
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  useEffect(() => {
    if (phase !== "grading" && phase !== "not_graded") return;
    gradeRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [phase]);

  async function runSearch(value: string) {
    const normalized = value.trim();
    const sequence = ++searchSequence.current;
    if (normalized.length < 2) {
      setResults([]);
      setSearched(false);
      setSearching(false);
      return;
    }
    setSearching(true);
    try {
      const response = await provider.search(normalized, { limit: 8 });
      if (sequence !== searchSequence.current) return;
      setSource(response.source);
      setResults(response.data);
      setSearched(true);
      if (response.data.length === 0 && noResultTracked.current !== normalized) {
        noResultTracked.current = normalized;
        trackEvent("search_no_result", { query_len: normalized.length });
      }
    } catch {
      if (sequence === searchSequence.current) {
        setResults([]);
        setSearched(true);
        setIndexError(true);
      }
    } finally {
      if (sequence === searchSequence.current) setSearching(false);
    }
  }

  function onQueryChange(value: string) {
    setQuery(value);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => void runSearch(value), 250);
  }

  async function startGrading(row: PublicIndexRow, eventName: "search" | "chip_used" | "surprise_me" = "search", tag?: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchSequence.current += 1;
    setSelectedName(row.n);
    setResults([]);
    setSearched(false);
    setPayload(null);
    setPhase("loading");
    trackEvent(eventName, { project_id: row.id, tag, query_len: query.trim().length || undefined });
    try {
      const response = await provider.getGrade(row.id);
      setSource(response.source);
      if (response.offline) trackEvent("offline_mode", { project_id: row.id });
      const next = response.data.payload;
      setPayload(next);
      window.history.pushState({ fg1Grade: row.id }, "", `/p/${row.id}`);
      trackPageView({ project_id: row.id });
      if (response.data.status === "graded") setPhase("grading");
      else {
        setPhase("not_graded");
        trackEvent("grade_viewed", { project_id: row.id });
      }
    } catch {
      setPhase("error");
    }
  }

  async function surprise(tag?: ShowcaseTag, chip?: ShowcaseChipId) {
    try {
      const response = await provider.surprise({ tag });
      if (!response.data) {
        setIndexError(true);
        return;
      }
      await startGrading(response.data, chip ? "chip_used" : "surprise_me", chip ?? tag);
    } catch {
      setIndexError(true);
    }
  }

  async function voted(city: string) {
    trackEvent("city_vote", { tag: city.slice(0, 40) });
    setLeaderboard((current) => {
      const found = current.find((item) => item.city.toLowerCase() === city.toLowerCase());
      if (found) return current.map((item) => item === found ? { ...item, votes: item.votes + 1 } : item);
      return [...current, { city, votes: 1 }];
    });
    try { setLeaderboard(await provider.getCityCounts()); } catch { /* optimistic count stays local */ }
  }

  function gradeComplete(next: GradePayload) {
    setPayload(next);
    setPhase("complete");
    trackEvent("grade_viewed", { project_id: next.project.project_id });
  }

  const id = payload?.project.project_id;
  const coverageLabel = coverage === null ? null : coverage >= 100
    ? `${(Math.floor(coverage / 100) * 100).toLocaleString("en-IN")}+ Ahmedabad projects`
    : `${coverage.toLocaleString("en-IN")} Ahmedabad projects`;

  return (
    <div className="flex-1">
      <nav aria-label="Main navigation" className="border-b border-crux-line bg-crux-bg-primary/85">
        <div className="crux-container flex min-h-16 items-center justify-between gap-4">
          <Link href="/" className="flex min-h-11 items-center gap-2.5 rounded-sm text-crux-text-primary">
            <span className="flex items-baseline gap-2.5">
              <span className="text-[21px] font-bold tracking-[-0.03em]">CRUX</span>
              <span className="flex items-baseline gap-1.5">
                <span className="relative -top-[3.5px] text-[10px] text-crux-text-muted">by</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/comfhutt-logo.svg" alt="ComfHutt" className="h-[13px] w-auto opacity-50" />
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-6">
            <Link href="/methodology" className="inline-flex min-h-11 items-center px-2 text-[13px] font-medium text-crux-text-secondary hover:text-crux-text-primary">Method</Link>
            <Link href="#how-it-works" className="hidden min-h-11 items-center text-[13px] font-medium text-crux-text-secondary hover:text-crux-text-primary sm:inline-flex">How it works</Link>
            <Link href="#features" className="hidden min-h-11 items-center text-[13px] font-medium text-crux-text-secondary hover:text-crux-text-primary lg:inline-flex">Seven checks</Link>
            <Link href="#pricing" className="hidden min-h-11 items-center text-[13px] font-medium text-crux-text-secondary hover:text-crux-text-primary md:inline-flex">Pricing</Link>
            {/* A full page load: the dashboard needs the sign-in service, which this page does not carry. */}
            <a href={isSignedIn ? "/dashboard" : "/signin"} className="inline-flex min-h-11 items-center px-2 text-[13px] font-medium text-crux-text-secondary hover:text-crux-text-primary">{isSignedIn ? "Dashboard" : "Sign in"}</a>
            <Link href="#search" className="btn-crux btn-crux--sm hidden sm:inline-flex">Search catalog</Link>
          </div>
        </div>
      </nav>
      {phase === "idle" && (
      <section className="crux-frame crux-frame--bare relative overflow-hidden bg-crux-bg-primary pb-10 pt-12 md:pb-16 md:pt-20">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-x-0 top-0 h-[80%]" style={{ background: "radial-gradient(ellipse 62% 58% at 50% 0%, var(--color-crux-green-tint) 0%, transparent 72%)" }} />
          <div className="crux-plot" />
        </div>
        <div className="crux-container relative text-center">
          <span className="crux-chip bg-white shadow-[var(--shadow-premium-sm)]"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-crux-green-mid" />CRUX Preview · Ahmedabad</span>
          <h1 className="anim-rise mx-auto mt-7 max-w-[16ch] text-balance font-extrabold text-crux-text-primary" style={{ fontSize: "clamp(36px, 8vw, 88px)", lineHeight: 0.96, letterSpacing: "-0.045em" }}>
            The <span className="text-crux-green-dark" style={{ letterSpacing: "-0.06em" }}>CRUX</span> of any property, <span className="t-voice font-normal tracking-normal text-crux-green-dark">in minutes.</span>
          </h1>
          <p className="t-lead mx-auto mt-6 max-w-[54ch] text-pretty text-crux-text-secondary">
            Free grades from stored GujRERA filings and cited public records. See what the record says, what it doesn’t, and why. No sign-in, no quota.
          </p>
          {coverageLabel && <p className="mt-4 text-[13px] font-medium text-crux-green-dark">{coverageLabel}, more cities every week.</p>}
        </div>
      </section>
      )}

      <div id="search" className="sticky top-0 z-30 border-y border-crux-line bg-crux-bg-primary/95 py-3 backdrop-blur-sm">
        <div className="crux-container">
          <form role="search" className="relative mx-auto max-w-3xl" onSubmit={(event) => {
            event.preventDefault();
            if (results[0]) void startGrading(results[0]);
            else void runSearch(query);
          }}>
            <label htmlFor="project-search" className="sr-only">Search by project, builder or area</label>
            <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-crux-text-muted" size={21} />
            <input
              id="project-search"
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder={PLACEHOLDERS[placeholder]}
              autoComplete="off"
              enterKeyHint="search"
              aria-controls="project-results"
              className="min-h-14 w-full rounded-[var(--radius-control)] border border-crux-border bg-white py-3 pl-12 pr-12 text-[16px] text-crux-text-primary shadow-[var(--shadow-premium-md)] outline-none placeholder:text-crux-text-muted focus:border-crux-green-mid focus:ring-4 focus:ring-crux-green/15"
            />
            {query && <button type="button" aria-label="Clear search" onClick={() => onQueryChange("")} className="absolute right-1 top-1/2 min-h-11 min-w-11 -translate-y-1/2 text-[20px] text-crux-text-secondary">×</button>}
            {(results.length > 0 || searching) && (
              <div id="project-results" className="absolute inset-x-0 top-[calc(100%+8px)] overflow-hidden rounded-[var(--radius-card)] border border-crux-border bg-white shadow-[var(--shadow-premium-lg)]" aria-live="polite">
                {searching ? <p className="p-4 text-[14px] text-crux-text-secondary">Searching the project index…</p> : (
                  <ul className="divide-y divide-crux-line">
                    {results.map((row) => (
                      <li key={row.id}>
                        <button type="button" data-project-id={row.id} onClick={() => void startGrading(row)} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-crux-bg-secondary focus-visible:bg-crux-bg-secondary">
                          <Building2 aria-hidden className="shrink-0 text-crux-green-dark" size={20} />
                          <span className="min-w-0 flex-1">
                            <span className="block break-words text-[15px] font-semibold text-crux-text-primary">{row.n}</span>
                            <span className="mt-0.5 block text-[13px] text-crux-text-secondary">{[row.b, row.a || row.d].filter(Boolean).join(" · ")}</span>
                          </span>
                          <span className="shrink-0 text-[12px] font-medium text-crux-green-dark">{resultMode(row)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </form>
        </div>
      </div>

      <div className="crux-container py-6">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-4">
          <button type="button" onClick={() => void surprise()} className="btn-crux btn-crux--outline min-h-12 gap-2 px-5">
            <Dices size={18} aria-hidden />Surprise me
          </button>
          {chips.length > 0 && (
            <div aria-label="Showcase searches" className="flex flex-wrap justify-center gap-2">
              {CHIPS.filter((chip) => chips.includes(chip.id)).map((chip) => (
                <button key={chip.id} type="button" onClick={() => void surprise(chip.tag, chip.id)} className="crux-chip min-h-11 px-4 text-[13px] hover:border-crux-green-mid">
                  {chip.label}
                </button>
              ))}
            </div>
          )}
          <p className="text-center text-[13px] text-crux-text-secondary">CRUX Preview: Ahmedabad. More cities every week.</p>
          {source === "booth" && <p role="status" className="flex items-center gap-2 text-[13px] text-crux-warning"><WifiOff size={15} aria-hidden />Offline mode: showing the bundled booth copy.</p>}
          {source === "fixture" && <p role="status" className="text-[13px] text-crux-text-muted">Development fixture data.</p>}
          {indexError && phase !== "loading" && <p role="status" className="text-center text-[13px] text-crux-text-secondary">The project service is unavailable right now. Try again shortly; no grade has been guessed.</p>}
        </div>

        {searched && !searching && results.length === 0 && query.trim().length >= 2 && phase === "idle" && (
          <section className="surface-card mx-auto mt-6 max-w-2xl p-6" aria-labelledby="no-result-title">
            <h2 id="no-result-title" className="t-h3">Not in the current project index</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-crux-text-secondary">That search is not in the Ahmedabad catalog yet. Leave your email only if you want to hear when more projects are added; this does not start a new grading request.</p>
            <NotifyForm className="mt-5" query={query.trim().slice(0, 80)} onSubmit={submitNotify} onNotify={() => trackEvent("notify_signup")} />
          </section>
        )}

        {phase === "loading" && (
          <div className="surface-panel mx-auto mt-8 max-w-3xl animate-pulse p-7 motion-reduce:animate-none" aria-busy="true">
            <p className="t-eyebrow text-crux-green-dark">CRUX Preview</p>
            <p className="t-h3 mt-3">Finding the stored checks for {selectedName}…</p>
          </div>
        )}
        {phase === "error" && (
          <section className="surface-card mx-auto mt-8 max-w-2xl p-7 text-center">
            <h2 className="t-h3">We couldn’t open {selectedName}</h2>
            <p className="mt-3 text-[14px] text-crux-text-secondary">The live service and booth copy could not provide this project. Try another search or come back shortly.</p>
            <button type="button" className="btn-crux btn-crux--outline mt-6 min-h-12 px-5" onClick={() => setPhase("idle")}>Back to search</button>
          </section>
        )}
        {payload && (phase === "grading" || phase === "complete") && (
          <div ref={gradeRef} className="mx-auto mt-8 max-w-5xl scroll-mt-24">
            <p role="status" className="sr-only">{phase === "grading" ? en.announce.reading({ project: payload.project.name }) : en.announce.result({ project: payload.project.name, result: payloadResult(payload, en) })}</p>
                <GradeView
                  key={payload.project.project_id}
                  payload={payload}
                  arriving={phase === "grading"}
                  moment={
                    <GradingPanel
                      payload={payload}
                      onComplete={gradeComplete}
                      onPlayingChange={setPlaying}
                      onAnimationCompleted={(projectId) => trackEvent("animation_completed", { project_id: projectId })}
                      onAnimationSkipped={(projectId) => trackEvent("animation_skipped", { project_id: projectId })}
                    />
                  }
                  actions={<ShareButtons projectId={payload.project.project_id} projectName={payload.project.name} shareText="CRUX Preview — stored public records, not a valuation." onShare={(_channel, projectId) => trackEvent("share", { project_id: projectId })} />}
                  onSubmitNotify={submitNotify}
                  onNotify={(projectId) => trackEvent("notify_signup", { project_id: projectId })}
                  onCheckExpanded={(checkId) => trackEvent("check_expanded", { project_id: payload.project.project_id, tag: checkId })}
                />
          </div>
        )}
        {payload && phase === "not_graded" && (
          <div ref={gradeRef} className="scroll-mt-24">
            <NotGradedView payload={payload} onSubmitNotify={submitNotify} onNotify={(projectId) => trackEvent("notify_signup", { project_id: projectId })} />
          </div>
        )}
      </div>

      <section className="crux-frame bg-white py-14 md:py-20" aria-labelledby="grade-my-city">
        <div className="crux-container">
          <div className="surface-card relative mx-auto max-w-3xl overflow-hidden p-6 md:p-9">
            <div aria-hidden className="crux-plot opacity-40" />
            <div className="relative">
              <span className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] bg-crux-green-tint"><MapPin aria-hidden className="text-crux-green-dark" size={23} /></span>
              <p className="t-eyebrow mt-5 text-crux-green-dark">Beyond Ahmedabad</p>
              <h2 id="grade-my-city" className="t-h2 mt-3">Grade my city</h2>
              <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-crux-text-secondary">Vote for where CRUX should read the public record next. One email, one city, no marketing list. Live votes appear below.</p>
              <WaitlistForm className="mt-6" onSubmit={submitWaitlist} onVote={(city) => void voted(city)} leaderboard={leaderboard} />
            </div>
          </div>
        </div>
      </section>

      <FeedbackSheet
        page={id ? `/p/${id}` : "/"}
        projectId={id}
        isGrading={phase === "grading" && playing}
        onSubmit={submitFeedback}
        onOpen={() => trackEvent("feedback_opened", { project_id: id })}
        onSent={() => trackEvent("feedback_sent", { project_id: id })}
      />
    </div>
  );
}
