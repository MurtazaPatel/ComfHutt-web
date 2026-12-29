/** The words for what a visit can hold. One place, so that Behaviour and Visits never name the same thing twice. */
import { capital } from "./words";

export type Signal = "serious" | "deeper" | "comparing" | "again" | "doubting" | "hesitating" | "lost" | "left_at_grade";
/** `what` is the exact rule the server counts by. `of`: what the share is taken from. */
export const SIGNALS: Record<Signal, { name: string; what: string; of: "grade" | "visits" }> = {
  serious: { name: "Serious", what: "Saved a project or used a checklist after seeing a grade.", of: "grade" },
  deeper: { name: "Looked deeper", what: "Opened a check, asked, checked a message or compared after seeing a grade.", of: "grade" },
  comparing: { name: "Comparing", what: "Saw the grades of two or more projects, or put them side by side.", of: "visits" },
  hesitating: { name: "Hesitating", what: "Stopped for 1 to 30 minutes after a grade, then went on.", of: "grade" },
  again: { name: "Back to the same grade", what: "Opened the same grade again 10 minutes later or more.", of: "grade" },
  left_at_grade: { name: "Left at the grade", what: "The grade was the last thing they did.", of: "grade" },
  doubting: { name: "Doubting a promise", what: "Put a message from a broker or builder beside the record.", of: "visits" },
  lost: { name: "Did not find it", what: "Two or more searches that found nothing.", of: "visits" },
};
export const signalName = (v: string) => SIGNALS[v as Signal]?.name ?? capital(v);

const ACTIONS: Record<string, string> = {
  page_view: "Opened a page", search: "Searched", search_no_result: "Searched and found nothing", chip_used: "Used a suggestion button", surprise_me: "Asked for a random project",
  animation_completed: "Watched the grading animation to the end", animation_skipped: "Skipped the grading animation", grade_viewed: "Saw a grade", check_expanded: "Opened one check",
  question_asked: "Asked a question", claim_checked: "Checked a message against the record", project_saved: "Saved a project", checklist_used: "Used a checklist", compare_opened: "Compared projects",
  share: "Shared", notify_signup: "Asked to be told later", city_vote: "Voted for a city", offline_mode: "Lost the connection", feedback_opened: "Opened the feedback box", feedback_sent: "Sent feedback",
};
export const actionName = (v: string) => ACTIONS[v] ?? capital(v);

/** How long something took, for a reader: whole seconds, then minutes, then hours. */
export function lasted(s: number | null | undefined): string {
  if (s === null || s === undefined) return "Not known";
  const v = Math.round(s);
  if (v < 60) return `${v} s`;
  const m = Math.floor(v / 60);
  return m < 60 ? `${m} min${v % 60 ? ` ${v % 60} s` : ""}` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
}
