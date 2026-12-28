import Link from "next/link";
import { formatDate } from "@/components/fg1/format";
import type { Guide } from "@/content/guides";
import { en } from "@/lib/ask/words/en";
import { fetchPublicGrade } from "@/lib/fg1-server";

/** The guide's point on a real project, in the stored record's own words. Nothing is shown once the record no longer has it. */
export default async function RealExample({ project, point, about }: NonNullable<Guide["example"]>) {
  const result = await fetchPublicGrade(project);
  if (result.kind !== "graded") return null;
  const { payload } = result;
  const found = payload.starting_points?.find(({ id, saw }) => id === point && saw.toLowerCase().includes(about.toLowerCase()));
  if (!found) return null;
  return (
    <aside aria-label="An example from a real project" className="surface-ink mt-8 rounded-[var(--radius-panel)] p-6 md:p-7">
      <p className="t-eyebrow text-crux-mint">On a real project: {payload.project.name}</p>
      <p className="mt-4 text-pretty text-[18px] font-semibold leading-snug text-crux-ink-text">{found.saw}</p>
      <p className="mt-3 text-[15px] leading-relaxed text-crux-ink-muted">{found.why}</p>
      <Link href={`/p/${project}`} className="mt-4 inline-flex min-h-11 items-center font-medium text-crux-mint underline underline-offset-4">See all seven checks for this project</Link>
      <p className="mt-2 text-[13px] leading-relaxed text-crux-ink-muted">Source: GujRERA public records, graded on {formatDate(payload.graded_at, en)}. Not a valuation.</p>
    </aside>
  );
}
