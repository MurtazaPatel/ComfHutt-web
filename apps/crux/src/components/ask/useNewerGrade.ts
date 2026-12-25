"use client";

import { useEffect, useState } from "react";
import { readGrade } from "@/lib/ask/grades";
import type { GradePayload } from "@/lib/fg1/types";
import { last } from "./chat-parts";
import type { Turn } from "./useAskThread";

export function useNewerGrade(subject: GradePayload | null, turns: Turn[], busy: boolean) {
  /** A newer grade than the one on the open card, found while it was open. */
  const [newer, setNewer] = useState<GradePayload | null>(null);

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

  return [newer, setNewer] as const;
}
