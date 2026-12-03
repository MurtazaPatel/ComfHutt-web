/**
 * Numbers for the marketing and methodology pages.
 *
 * Every figure here is read live from `GET /crux/stats/landing`, which counts the
 * same corpus the grading engine reads. There are no hardcoded numbers in this
 * file, and none may be added: a number is either returned by that endpoint or it
 * is not shown.
 *
 * If the call fails or times out, `getLandingStats()` returns `null` and the UI
 * hides the stats block. It never renders a dash, a zero or an older number.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

export interface LandingStats {
  projectsCount: number;
  districts: Array<{ name: string; projectsCount: number }>;
  /** Grades on the current methodology version. Absent when the backend could not count it. */
  gradedCount: number | null;
  methodologyVersion: string;
  methodologyHash: string;
  /** ISO timestamp of when the backend measured these figures. */
  measuredAt: string;
}

/**
 * Fetch the live counters. Server-side, revalidated hourly, 3 second timeout.
 * Returns null on any failure, including a partial or malformed payload.
 */
export async function getLandingStats(): Promise<LandingStats | null> {
  try {
    const res = await fetch(`${API_URL}/crux/stats/landing`, {
      next: { revalidate: 3600 },
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;

    const body = (await res.json()) as Record<string, unknown>;
    if (!body || body.success !== true) return null;

    const projectsCount = numberOrNull(body.projects_count);
    const version = body.methodology_version;
    const hash = body.methodology_hash;
    const measuredAt = body.measured_at;
    if (
      projectsCount === null ||
      typeof version !== "string" ||
      typeof hash !== "string" ||
      typeof measuredAt !== "string" ||
      Number.isNaN(Date.parse(measuredAt)) ||
      !Array.isArray(body.districts)
    ) {
      return null;
    }

    const districts: LandingStats["districts"] = [];
    for (const d of body.districts as Array<Record<string, unknown>>) {
      const count = numberOrNull(d?.projects_count);
      if (typeof d?.name !== "string" || count === null) return null;
      districts.push({ name: d.name, projectsCount: count });
    }

    return {
      projectsCount,
      districts,
      gradedCount: numberOrNull(body.graded_count),
      methodologyVersion: version,
      methodologyHash: hash,
      measuredAt,
    };
  } catch {
    return null;
  }
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Indian digit grouping: 3,116 not 3116. */
export function formatCount(value: number): string {
  return value.toLocaleString("en-IN");
}

/** "4 December 2026", in IST so the date matches what the founder sees. */
export function formatAsOf(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}
