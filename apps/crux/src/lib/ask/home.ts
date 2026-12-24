import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import { fetchPublicGrade } from "@/lib/fg1-server";
import { homeStarts, type HomeStart } from "./starts";

/** What the chat home shows about projects: names to try, and real places to start. Never a grade. */
export interface HomeData {
  projects: { id: string; name: string; label: string }[];
  starts: HomeStart[];
}

/**
 * Read on the server, from the same stored answers the project pages use, so the first screen is whole when it
 * arrives and nothing moves. The answers carry each project's tag: when one is hidden or graded again, the page
 * that shows it is dropped too. Null when they cannot be read, and then the browser reads them itself.
 */
export async function readHome(): Promise<HomeData | null> {
  const results = await Promise.all(LAUNCH_PROJECTS.map(async (project) => ({ ...project, result: await fetchPublicGrade(project.id) })));
  const read = results.flatMap(({ id, label, result }) => ("payload" in result && result.payload ? [{ id, label, payload: result.payload }] : []));
  if (read.length === 0) return null;
  return {
    projects: read.map(({ id, label, payload }) => ({ id, label, name: payload.project.name })),
    starts: homeStarts(read.map(({ payload }) => payload)),
  };
}
