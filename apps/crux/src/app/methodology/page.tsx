import { gradeHref } from "@/config/ask";
import type { Metadata } from "next";
import Link from "next/link";
import FooterCTA from "@/components/landing/FooterCTA";
import { CGM21_CHECKS } from "@/content/cgm21";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Methodology — CGM-2.1",
  description: "How CRUX Free Grade works: the seven CGM-2.1 checks, Safety and Worth pillars, Lettered and Scorecard results, public sources, confidence and Clear Limits.",
  alternates: { canonical: "/methodology" },
};

const MODES = [
  { name: "Lettered", body: "A Full or Provisional result shows A+ to D. Provisional means the evidence is still limited, and the letter is capped as required by CGM-2.1. The grade page explains the evidence and confidence." },
  { name: "Scorecard", body: "A Partial result can show ‘Scorecard, x of 7 checks’, with no letter. It must score at least four checks including Legal and Delivery, have at least eight true grading steps, a complete property-facts panel, readable reasons and sources, and a clear gaps block. Otherwise it is Not graded yet." },
  { name: "Not graded yet", body: "The available records do not support a useful public result. CRUX does not fill the gap with an estimated letter or a silent average. You can request an availability notification." },
] as const;

function PageLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="inline-flex min-h-11 items-center font-medium text-crux-green-dark underline underline-offset-4">{children}</Link>;
}

export default function MethodologyPage() {
  return (
    <>
      <main data-ask="" className="flex-1">
        <header className="border-b border-crux-line bg-white">
          <div className="crux-container flex min-h-16 items-center justify-between">
            <Link href="/" className="inline-flex min-h-11 items-center text-[22px] font-bold tracking-[-0.03em]">CRUX</Link>
            <PageLink href={gradeHref()}>Find a project</PageLink>
          </div>
        </header>

        <section className="crux-frame crux-frame--bare bg-crux-bg-primary py-14 md:py-20">
          <div className="crux-container max-w-4xl">
            <span className="crux-chip">CRUX Free Grade · CGM-2.1</span>
            <h1 className="t-h2 mt-6">The method behind the grade</h1>
            <p className="t-lead mt-5 max-w-[62ch] text-crux-text-secondary">
              CRUX applies the same deterministic rules to stored public records, then shows the result and its limits. The nightly grading view replays that stored work; it does not contact government sites when you open a project.
            </p>
          </div>
        </section>

        <section aria-labelledby="display-modes" className="bg-white py-14 md:py-20">
          <div className="crux-container">
            <h2 id="display-modes" className="t-h2">Three honest ways a project can appear</h2>
            <div className="mt-10 grid gap-px overflow-hidden rounded-[var(--radius-panel)] border border-crux-border bg-crux-border md:grid-cols-3">
              {MODES.map((mode) => <article key={mode.name} className="bg-white p-6 md:p-7"><h3 className="t-h3">{mode.name}</h3><p className="mt-3 text-[14px] leading-relaxed text-crux-text-secondary">{mode.body}</p></article>)}
            </div>
            <p className="mt-5 max-w-[75ch] text-[13px] leading-relaxed text-crux-text-muted">Scorecard is a time-limited Preview display controlled by the published launch rule. Its removal never changes a stored score; affected projects become Not graded yet.</p>
          </div>
        </section>

        <section aria-labelledby="seven-checks" className="crux-frame bg-crux-bg-primary py-14 md:py-20">
          <div className="crux-container">
            <p className="t-eyebrow text-crux-green-dark">L · D · B · C · X · P · Z</p>
            <h2 id="seven-checks" className="t-h2 mt-4">The seven CGM-2.1 checks</h2>
            <ol className="mt-10 grid gap-px overflow-hidden rounded-[var(--radius-panel)] border border-crux-border bg-crux-border md:grid-cols-2">
              {CGM21_CHECKS.map((check) => (
                <li key={check.code} className="bg-white p-6 md:p-7">
                  <div className="flex items-start gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-crux-green-tint font-mono text-[15px] font-semibold text-crux-green-dark">{check.code}</span><div><h3 className="t-h3">{check.name}</h3><p className="mt-3 text-[14px] leading-relaxed text-crux-text-secondary">{check.body}</p></div></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="pillars" className="bg-white py-14 md:py-20">
          <div className="crux-container grid gap-10 md:grid-cols-2">
            <div>
              <h2 id="pillars" className="t-h2">Safety and Worth</h2>
              <p className="mt-5 text-[15px] leading-relaxed text-crux-text-secondary">Legal, Delivery, Builder and Paperwork form <strong className="text-crux-text-primary">Safety</strong>. Location, Price and Land form <strong className="text-crux-text-primary">Worth</strong>. Both appear separately on the grade.</p>
              <p className="mt-4 text-[15px] leading-relaxed text-crux-text-secondary">Safety includes a weakest-link drag and a ceiling, so a strong address or price cannot hide a weak safety record. When a check is not assessed, its weight can move only inside the same pillar.</p>
            </div>
            <div className="surface-card p-6 md:p-7">
              <h3 className="t-h3">Confidence is shown, not hidden</h3>
              <p className="mt-3 text-[14px] leading-relaxed text-crux-text-secondary">Each check’s confidence reflects coverage, freshness, source authority and sanity checks. Those confidences combine using the same effective check weights as the grade. Thin evidence lowers confidence or removes the letter; it never creates a made-up score.</p>
              <p className="mt-3 text-[14px] leading-relaxed text-crux-text-secondary">Every gap says “not assessed” or “coming soon”, with a reason. Every grade shows when its records were last checked.</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="sources" className="crux-frame bg-crux-bg-primary py-14 md:py-20">
          <div className="crux-container max-w-4xl">
            <h2 id="sources" className="t-h2">Records and their limits</h2>
            <ul className="mt-7 space-y-4 text-[15px] leading-relaxed text-crux-text-secondary">
              <li><strong className="text-crux-text-primary">GujRERA public records:</strong> registrations, certified filings, quarterly progress, inventory, declared prices and complaint records.</li>
              <li><strong className="text-crux-text-primary">Public legal items:</strong> GujRERA complaints and CIN-matched IBBI insolvency records, each with a source link. No name-only court match and no public banner naming an individual.</li>
              <li><strong className="text-crux-text-primary">Map and neighbourhood data:</strong> Overture Maps, government school, hospital and transport records, and Google Places Aggregate. Google Maps is credited where used.</li>
              <li><strong className="text-crux-text-primary">Air quality:</strong> where shown, it carries the Google credit and averaging period and has zero effect on the launch grade.</li>
            </ul>
            <p className="mt-6 text-[14px] leading-relaxed text-crux-text-secondary">Records can be missing, stale, mis-indexed or wrong. Source dates and coverage limits belong to the grade, not to fine print elsewhere.</p>
          </div>
        </section>

        <section aria-labelledby="guardrails" className="bg-white py-14 md:py-20">
          <div className="crux-container max-w-4xl">
            <h2 id="guardrails" className="t-h2">Guardrails and change control</h2>
            <p className="mt-5 text-[15px] leading-relaxed text-crux-text-secondary">Confirmed revocation, certain project-land or court restrictions, admitted insolvency, money anomalies and expired registration can cap a result when CGM-2.1 says so. Zoning, reservation and building-use gates that still need validation stay off. A gate uses stored evidence and is logged; it is not learned from visitor feedback.</p>
            <p className="mt-4 text-[15px] leading-relaxed text-crux-text-secondary">Engine weights and gates change only through a human-approved, versioned release. Visitor “looks wrong” feedback goes to a private review list and never changes a grade automatically.</p>
          </div>
        </section>

        <section aria-labelledby="limits" className="crux-frame bg-crux-bg-primary py-14 md:py-20">
          <div className="crux-container max-w-4xl">
            <h2 id="limits" className="t-h2">Clear Limits</h2>
            <p className="mt-5 text-[15px] leading-relaxed text-crux-text-secondary"><strong className="text-crux-text-primary">Preview, not a valuation.</strong> A grade is CRUX’s opinion from the records available on the date shown. It is not investment advice, a legal opinion, a title search, an audit, a site inspection or a prediction of outcomes.</p>
            <p className="mt-4 text-[15px] leading-relaxed text-crux-text-secondary">The bands have not been calibrated as a forecast of what will happen to a project. Read the linked records and use your own lawyer, chartered accountant and technical adviser before making a decision.</p>
            <div className="mt-6 flex flex-wrap gap-x-6"><PageLink href="/disclaimer">Read the full disclaimer</PageLink><PageLink href="/dispute">Dispute a grade</PageLink></div>
          </div>
        </section>

        <section aria-labelledby="version" className="bg-white py-14 md:py-20">
          <div className="crux-container max-w-4xl">
            <h2 id="version" className="t-h2">The exact rulebook behind each grade</h2>
            <p className="mt-5 text-[15px] leading-relaxed text-crux-text-secondary">Every grade carries its own CGM methodology version and hash. That fingerprint identifies the rules used for that project; the site does not substitute a global or older engine version.</p>
            <div className="mt-6"><PageLink href={gradeHref()}>Open a project grade</PageLink></div>
          </div>
        </section>
      </main>
      <FooterCTA />
    </>
  );
}
