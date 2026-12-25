import type { GradePayload } from "@/lib/fg1/types";
import type { Words } from "./words/en";

/**
 * Projects whose stored letter and Land score are still trial figures, by GujRERA project id.
 *
 * Nothing stored says so, so it is said here: wherever the chat shows one of these results it is marked as
 * test data. No figure is changed, added or hidden. Empty since the four launch grades were approved as
 * final; put a project here if its grade is shown before it is approved.
 */
const TRIAL: ReadonlySet<string> = new Set<string>();

export const isTrial = (projectId: string): boolean => TRIAL.has(projectId);

/** "Grade B+", or "Grade B+, test data" while it is a trial. */
export function gradeText(projectId: string, letter: string, words: Words): string {
  return isTrial(projectId) ? words.result.gradeTrial({ letter }) : words.result.grade({ letter });
}

/** The same record with its trial figures marked in the words around them. Safe to apply twice. */
export function markTrial(payload: GradePayload, words: Words): GradePayload {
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
