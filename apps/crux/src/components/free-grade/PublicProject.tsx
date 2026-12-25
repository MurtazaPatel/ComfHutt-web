"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { FeedbackSheet, GradeView, NotGradedView, NotifyForm, ShareButtons } from "@/components/fg1";
import { getFg1DataProvider } from "@/lib/fg1/provider";
import { trackEvent, trackPageView } from "@/lib/fg1/analytics";
import type { ServerGradeResult } from "@/lib/fg1-server";
import { submitFeedback, submitNotify } from "./writes";

function ProjectHeader() {
  return (
    <div className="crux-container flex min-h-16 items-center justify-between gap-4">
      <Link href="/" className="inline-flex min-h-11 items-center text-[22px] font-bold tracking-[-0.03em] text-crux-text-primary">CRUX</Link>
      <Link href="/#search" className="inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-crux-green-dark"><ArrowLeft size={16} aria-hidden />New search</Link>
    </div>
  );
}

export default function PublicProject({ projectId, initialResult }: { projectId: string; initialResult: ServerGradeResult }) {
  const [result, setResult] = useState(initialResult);
  const [loading, setLoading] = useState(initialResult.kind === "unavailable");
  const viewed = useRef(false);

  useEffect(() => {
    trackPageView({ project_id: projectId });
  }, [projectId]);

  useEffect(() => {
    if (initialResult.kind !== "unavailable") return;
    let cancelled = false;
    async function recover() {
      try {
        const response = await getFg1DataProvider().getGrade(projectId);
        if (cancelled) return;
        if (response.offline) trackEvent("offline_mode", { project_id: projectId });
        if (response.data.status === "graded") setResult({ kind: "graded", payload: response.data.payload });
        else setResult({ kind: "not_graded", payload: response.data.payload, reason: response.data.payload.not_graded_reason || "Not enough checked records yet." });
      } catch {
        if (!cancelled) setResult({ kind: "unavailable" });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void recover();
    return () => { cancelled = true; };
  }, [initialResult.kind, projectId]);

  useEffect(() => {
    if (result.kind === "graded" && !viewed.current) {
      viewed.current = true;
      trackEvent("grade_viewed", { project_id: projectId });
    }
  }, [projectId, result.kind]);

  const notify = (id?: string) => trackEvent("notify_signup", { project_id: id });
  const share = <ShareButtons
    projectId={projectId}
    projectName={result.kind === "graded" || result.kind === "not_graded" ? result.payload?.project.name : undefined}
    shareText="CRUX Preview — a grade from stored public records. Preview, not a valuation."
    onShare={(_channel, id) => trackEvent("share", { project_id: id })}
  />;

  return (
    <>
      <ProjectHeader />
      {loading ? (
        <main className="crux-container flex min-h-[55vh] items-center justify-center py-12" aria-busy="true">
          <div className="surface-card w-full max-w-xl p-7 text-center">
            <p className="t-eyebrow text-crux-green-dark">CRUX Preview</p>
            <p className="t-h3 mt-4">Looking for the stored grade…</p>
            <p className="mt-3 text-[14px] text-crux-text-secondary">If the live service is unreachable, we’ll try the bundled booth copy.</p>
          </div>
        </main>
      ) : result.kind === "graded" ? (
        <main className="flex-1">
          <GradeView
            payload={result.payload}
            actions={share}
            onSubmitNotify={submitNotify}
            onNotify={notify}
            onCheckExpanded={(checkId) => trackEvent("check_expanded", { project_id: projectId, tag: checkId })}
          />
        </main>
      ) : result.kind === "not_graded" ? (
        result.payload ? (
          <NotGradedView payload={result.payload} onSubmitNotify={submitNotify} onNotify={notify} />
        ) : (
          <main className="crux-container flex-1 py-10">
            <section className="surface-card mx-auto max-w-xl p-7">
              <span className="crux-chip">CRUX Preview</span>
              <h1 className="t-h3 mt-5">Not in our records yet</h1>
              <p className="mt-3 text-[15px] leading-relaxed text-crux-text-secondary">{result.reason} Leave your email if you want a notification when this project is available.</p>
              <NotifyForm className="mt-6" projectId={projectId} onSubmit={submitNotify} onNotify={notify} />
            </section>
          </main>
        )
      ) : result.kind === "suppressed" ? (
        <main className="crux-container flex-1 py-12">
          <section className="surface-card mx-auto max-w-xl p-7 text-center">
            <span className="crux-chip">CRUX Preview</span>
            <h1 className="t-h3 mt-5">Temporarily unavailable</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-crux-text-secondary">{result.reason}</p>
            <Link href="/#search" className="btn-crux mt-7 min-h-12 px-6">Find another project</Link>
          </section>
        </main>
      ) : (
        <main className="crux-container flex-1 py-12">
          <section className="surface-card mx-auto max-w-xl p-7 text-center">
            <span className="crux-chip">CRUX Preview</span>
            <h1 className="t-h3 mt-5">This grade couldn’t load</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-crux-text-secondary">The live service and booth copy are both unavailable right now. Nothing has been graded or guessed.</p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <button type="button" className="btn-crux min-h-12 px-6" onClick={() => window.location.reload()}>Try again</button>
              <Link href="/#search" className="btn-crux btn-crux--outline min-h-12 px-6">Back to search</Link>
            </div>
          </section>
        </main>
      )}
      {!loading && (
        <FeedbackSheet
          page={`/p/${projectId}`}
          projectId={projectId}
          onSubmit={submitFeedback}
          onOpen={() => trackEvent("feedback_opened", { project_id: projectId })}
          onSent={() => trackEvent("feedback_sent", { project_id: projectId })}
        />
      )}
    </>
  );
}
