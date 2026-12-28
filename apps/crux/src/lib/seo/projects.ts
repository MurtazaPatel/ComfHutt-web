import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { countsShops, formatDate } from "@/components/fg1/format";
import { ASK_CHAT_ENABLED } from "@/config/ask";
import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import { isTrial } from "@/lib/ask/trial";
import { en } from "@/lib/ask/words/en";
import type { GradePayload } from "@/lib/fg1/types";
import { fetchPublicGrade } from "@/lib/fg1-server";

/** What search engines and AI tools are told about a graded project. Every word comes from the stored record. */

/** "B+", "B+ (provisional)", or null when there is no letter to name. A letter never travels without its "provisional". */
export function namedLetter(payload: GradePayload): string | null {
  if (payload.display_mode !== "lettered" || !payload.grade_letter) return null;
  return payload.overall.output_level === "provisional" ? `${payload.grade_letter} (provisional)` : payload.grade_letter;
}

/** People search for a project by its name and city, and often add "RERA". */
export function projectTitle({ project }: GradePayload, letter: string | null): string {
  const city = project.district && !project.name.toLowerCase().includes(project.district.toLowerCase()) ? ` ${project.district}` : "";
  return `${project.name}${city}: RERA check${letter ? `, Grade ${letter}` : ""}`;
}

/** The figures a buyer looks for first. One that is not on record is left out. */
export function projectDescription({ project, facts }: GradePayload): string {
  const parts = [
    project.promoter_name && `By ${project.promoter_name}`,
    project.rera_completion_date && `RERA completion date ${formatDate(project.rera_completion_date, en)}`,
    facts?.booked_units != null && project.total_units && `${facts.booked_units} of ${project.total_units} units booked${countsShops(project.project_type) ? " (shops included)" : ""}`,
    facts?.price && `average filed price ₹${facts.price.per_sqft.toLocaleString("en-IN")}/sq ft carpet, ${facts.price.basis === "unbooked" ? "unsold" : "booked"} units`,
  ].filter(Boolean);
  return `${parts.length ? `${parts.join(", ")}. ` : ""}Seven checks on public records, with sources. Not a valuation.`;
}

export interface ListedProject {
  id: string;
  /** Null when the record could not be read just now. */
  payload: GradePayload | null;
}

/**
 * The projects to name to search engines: those with a public grade. A project that is hidden or no longer graded
 * is left out. When one cannot be read, nothing is made: the last good page stays, and a project hidden meanwhile can never be
 * written back. Only a build goes on without the details, so that it does not need the backend.
 */
export async function listedProjects(): Promise<ListedProject[]> {
  const results = await Promise.all(LAUNCH_PROJECTS.map(async ({ id }) => ({ id, result: await fetchPublicGrade(id) })));
  return results.flatMap(({ id, result }): ListedProject[] => {
    if (ASK_CHAT_ENABLED && isTrial(id)) return [];
    if (result.kind === "graded") return [{ id, payload: result.payload }];
    if (result.kind !== "unavailable") return [];
    if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) throw new Error(`Project ${id} could not be read`);
    return [{ id, payload: null }];
  });
}
