import { formatAsOf, formatCount, type LandingStats } from "@/lib/landing-stats";

/**
 * Live counters, directly under the hero.
 *
 * Every figure comes from `/crux/stats/landing`. When that endpoint did not
 * answer, `stats` is null and the whole strip is absent: no dash, no placeholder,
 * no older number.
 */

interface ProofStripProps {
  stats: LandingStats | null;
}

export default function ProofStrip({ stats }: ProofStripProps) {
  if (!stats) return null;

  const counters: Array<{ value: number; label: string }> = [
    { value: stats.projectsCount, label: "RERA-registered projects in our corpus" },
    {
      value: stats.districts.length,
      label: stats.districts.length === 1 ? "District covered" : "Districts covered",
    },
  ];
  if (stats.gradedCount !== null) {
    counters.push({ value: stats.gradedCount, label: "Projects graded" });
  }

  const cols = counters.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2";

  return (
    <div className="w-full max-w-4xl mx-auto">
      <dl
        className={`grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-card)] border border-crux-border bg-crux-border shadow-[var(--shadow-premium-md)] ${cols}`}
      >
        {counters.map(({ value, label }) => (
          <div key={label} className="flex flex-col gap-1.5 bg-white px-4 py-6 text-center">
            <dt className="text-[26px] font-extrabold leading-none tracking-[-0.03em] text-crux-text-primary sm:text-[32px]">
              {formatCount(value)}
            </dt>
            <dd className="text-pretty text-[11px] leading-snug text-crux-text-secondary sm:text-[12px]">
              {label}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mx-auto mt-3 max-w-[78ch] text-pretty text-center text-[11px] leading-relaxed text-crux-text-muted">
        Source: GujRERA public records, as of {formatAsOf(stats.measuredAt)}.
      </p>
    </div>
  );
}
