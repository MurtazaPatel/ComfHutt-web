import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import type { GradePayload } from "@/lib/fg1/types";
import { en, type Words } from "./words/en";

/**
 * Projects whose stored letter and Land score are still trial figures.
 *
 * Nothing stored says so, so it is said here: wherever the chat shows one of these results it is marked as
 * test data. No figure is changed, added or hidden. Take a project off this list only when its grade has
 * been approved as final.
 */
const TRIAL: ReadonlySet<string> = new Set<string>(LAUNCH_PROJECTS.map((project) => project.id));

export const isTrial = (projectId: string): boolean => TRIAL.has(projectId);

/** "Grade B+", or "Grade B+, test data" while it is a trial. */
export function gradeText(projectId: string, letter: string, words: Words = en): string {
  return isTrial(projectId) ? words.result.gradeTrial({ letter }) : words.result.grade({ letter });
}

/** The same record with its trial figures marked in the words around them. Safe to apply twice. */
export function markTrial(payload: GradePayload, words: Words = en): GradePayload {
  if (!isTrial(payload.project.project_id) || payload.overall.summary.startsWith(words.trial.note)) return payload;
  return {
    ...payload,
    overall: {
      ...payload.overall,
      summary: `${words.trial.note} ${payload.overall.summary}`,
      output_level: payload.overall.output_level === "full" ? "provisional" : payload.overall.output_level,
    },
    checks: payload.checks.map((check) => (check.state === "scored" ? { ...check, headline: words.trial.headline({ headline: check.headline }) } : check)),
  };
}
