import { parseTexts, type Texts } from "@/lib/ask/texts";
import type { GradePayload } from "@/lib/fg1/types";
import { applyScorecardRulesToGrade } from "@/lib/fg1/sunset";
import { parseGradeResponse } from "@/lib/fg1/validation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

/** Names on the stored answers, so the backend can drop one project's or all of them (app/api/purge). */
export const GRADES_TAG = "grades";
export const gradeTag = (projectId: string): string => `grade-${projectId}`;

export type ServerGradeResult =
  | { kind: "graded"; payload: GradePayload }
  | { kind: "not_graded"; payload: GradePayload | null; reason: string }
  | { kind: "suppressed"; reason: string }
  | { kind: "unavailable" };

interface GradeEnvelope {
  payload?: unknown;
  error?: { code?: string; message?: string };
  reason_code?: string;
}

/** Server-side ISR read. It never runs the engine and never contains visitor data. */
export async function fetchPublicGrade(projectId: string): Promise<ServerGradeResult> {
  if (!/^\d{1,10}$/.test(projectId)) {
    return { kind: "not_graded", payload: null, reason: "This project is not in our records yet." };
  }
  try {
    const response = await fetch(`${API_URL}/cgm21/public/grade/${projectId}`, {
      // On a developer's own computer the records change under the page, so nothing is stored there.
      ...(process.env.NODE_ENV === "development" ? { cache: "no-store" as const } : { next: { revalidate: 3600, tags: [GRADES_TAG, gradeTag(projectId)] } }),
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    const body = await response.json().catch(() => null) as GradeEnvelope | null;
    if (response.status === 404 && body?.reason_code === "temporarily_unavailable") {
      return { kind: "suppressed", reason: "This project is temporarily unavailable while we review its records." };
    }
    if ((response.ok || response.status === 404) && body?.payload) {
      // The same Scorecard rule the browser applies, so a shared link and the chat never disagree.
      const parsed = applyScorecardRulesToGrade(parseGradeResponse(body, response.status === 404));
      if (parsed.payload.project.project_id !== projectId) return { kind: "unavailable" };
      if (parsed.status === "graded") return { kind: "graded", payload: parsed.payload };
      return {
        kind: "not_graded",
        payload: parsed.payload,
        reason: parsed.payload.not_graded_reason || "Not enough checked records yet for a public grade.",
      };
    }
    if (response.status === 404) {
      return {
        kind: "not_graded",
        payload: null,
        reason: body?.error?.message || "Not enough checked records yet for a public grade.",
      };
    }
    return { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}

/**
 * A record's sentences in Gujarati, under the same tags as its grade: what drops the grade drops these. Null when there
 * are none for this very grade, and the page then shows the English ones.
 */
export async function fetchPublicTexts(projectId: string, gradedAt: string): Promise<Texts | null> {
  if (!/^\d{1,10}$/.test(projectId)) return null;
  const stored = process.env.NODE_ENV === "development" ? { cache: "no-store" as const } : { next: { revalidate: 3600, tags: [GRADES_TAG, gradeTag(projectId)] } };
  try {
    // The grade's time is part of what the answer is stored under, so a new grade never meets the sentences of an old one.
    const headers = { Accept: "application/json", "X-Graded-At": gradedAt };
    const response = await fetch(`${API_URL}/cgm21/public/ask/words/${projectId}?lang=gu`, { ...stored, headers, signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const read = parseTexts(await response.json().catch(() => null), projectId);
    return read?.gradedAt === gradedAt ? read.texts : null;
  } catch {
    // The page is still whole in English sentences.
  }
  return null;
}
