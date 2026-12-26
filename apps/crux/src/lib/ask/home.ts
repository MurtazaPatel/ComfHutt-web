import { indiaDay, inTurn, LAUNCH_PROJECTS } from "@/config/launch-projects";
import { fetchPublicGrade, fetchPublicTexts } from "@/lib/fg1-server";
import type { LanguageTag } from "./language";
import { homeStarts, type HomeStart } from "./starts";
import { translate, type RecordTexts } from "./texts";

/** What the chat home shows about projects: names to try, and real places to start. Never a grade. */
export interface HomeData {
  /** The day these were put in turn for. The browser keeps to it, so the names do not change under the reader. */
  day: number;
  /** All that could be read, in the order of the list. */
  projects: { id: string; name: string; label: string }[];
  starts: HomeStart[];
  /** Which grades these are, so another language can be fetched for them. Their sentences are not sent along. */
  records: RecordTexts[];
}

/**
 * Read on the server, from the same stored answers the project pages use, so the first screen is whole when it
 * arrives and nothing moves. The answers carry each project's tag: when one is hidden or graded again, the page
 * that shows it is dropped too. Null when they cannot be read, and then the browser reads them itself.
 */
export async function readHome(lang: LanguageTag): Promise<HomeData | null> {
  const results = await Promise.all(LAUNCH_PROJECTS.map(async (project) => ({ ...project, result: await fetchPublicGrade(project.id) })));
  const read = results.flatMap(({ id, label, result }) => ("payload" in result && result.payload ? [{ id, label, payload: result.payload }] : []));
  if (read.length === 0) return null;
  const day = indiaDay();
  // Among equally strong points the first ones are shown, so these take turns too.
  const starts = homeStarts(inTurn(read, day).map(({ payload }) => payload));
  return {
    day,
    projects: read.map(({ id, label, payload }) => ({ id, label, name: payload.project.name })),
    starts: lang === "en" ? starts : await Promise.all(starts.map(async (start) => {
      const texts = await fetchPublicTexts(start.projectId, start.gradedAt);
      return texts ? { ...start, gu: translate(start.point, texts) } : start;
    })),
    records: read.map(({ id, payload }) => ({ id, gradedAt: payload.graded_at, texts: null })),
  };
}
