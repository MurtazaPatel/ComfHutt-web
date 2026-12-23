import { gradeHref } from "@/config/ask";
import Link from "next/link";
import { Check } from "lucide-react";
import ReportNotifyCard from "@/components/free-grade/ReportNotifyCard";

const FREE_FEATURES = ["Letter grade or Scorecard when records support one", "Seven checks with reasons and sources", "No sign-in or quota", "Public shareable grade page"];
const DETAILED_FEATURES = ["Detailed findings across all seven checks", "Property facts, evidence links and record dates", "Plain-language risks, gaps and questions to ask", "A report for one property, with no subscription"];
const VALUER_FEATURES = ["Everything in the Detailed CRUX Property Report", "A registered valuer reviews the price section", "The valuer does not change the CRUX grade", "One property, one-time report"];

function Features({ items, dark = false }: { items: string[]; dark?: boolean }) {
  return <ul className="mt-6 space-y-3">{items.map((item) => <li key={item} className={`flex items-start gap-2.5 text-[14px] leading-relaxed ${dark ? "text-crux-ink-text" : "text-crux-text-secondary"}`}><Check aria-hidden size={17} className={`mt-0.5 shrink-0 ${dark ? "text-crux-mint" : "text-crux-green-dark"}`} />{item}</li>)}</ul>;
}

export default function PricingSection() {
  return (
    <section id="pricing" className="crux-frame bg-crux-bg-primary py-16 md:py-24">
      <div className="crux-container">
        <div className="mx-auto max-w-2xl text-center">
          <p className="t-eyebrow text-crux-green-dark">Pricing</p>
          <h2 className="t-h2 mt-4">Free grade. Deeper reports when you need them.</h2>
          <p className="t-lead mx-auto mt-5 max-w-[54ch] text-crux-text-secondary">Builders never pay for a grade or a better outcome. Paid reports add detail and review; the underlying grade stays independent.</p>
        </div>

        <div className="mx-auto mt-12 grid max-w-6xl gap-5 md:grid-cols-3">
          <article className="surface-ink flex flex-col rounded-[var(--radius-panel)] p-6 shadow-[var(--shadow-premium-lg)] md:p-7">
            <p className="t-eyebrow text-crux-mint">Live now</p><h3 className="t-h3 mt-3 text-crux-ink-text">CRUX Free Grade</h3>
            <p className="mt-5 text-[42px] font-extrabold leading-none text-crux-ink-text">₹0</p><p className="mt-2 text-[13px] text-crux-ink-muted">Every project, every visitor</p>
            <div className="flex-1"><Features items={FREE_FEATURES} dark /></div>
            <Link href={gradeHref()} className="btn-crux btn-crux--block mt-7 min-h-12">Search the Ahmedabad catalog</Link>
          </article>

          <article className="surface-card flex flex-col rounded-[var(--radius-panel)] p-6 md:p-7">
            <p className="t-eyebrow text-crux-text-muted">Coming soon</p><h3 className="t-h3 mt-3">Detailed CRUX Property Report</h3>
            <p className="mt-5 text-[42px] font-extrabold leading-none">₹5,000</p><p className="mt-2 text-[13px] text-crux-text-muted">One-time · one property</p>
            <div className="flex-1"><Features items={DETAILED_FEATURES} /></div>
            <Link href="/#report-notify" className="btn-crux btn-crux--outline btn-crux--block mt-7 min-h-12">Notify me when it launches</Link>
          </article>

          <article className="surface-card flex flex-col rounded-[var(--radius-panel)] p-6 md:p-7">
            <p className="t-eyebrow text-crux-text-muted">Coming soon</p><h3 className="t-h3 mt-3">Valuer-Reviewed Property Report</h3>
            <p className="mt-5 text-[42px] font-extrabold leading-none">₹7,999</p><p className="mt-2 text-[13px] text-crux-text-muted">One-time · one property</p>
            <div className="flex-1"><Features items={VALUER_FEATURES} /></div>
            <Link href="/#report-notify" className="btn-crux btn-crux--outline btn-crux--block mt-7 min-h-12">Notify me when it launches</Link>
          </article>
        </div>
        <ReportNotifyCard />
      </div>
    </section>
  );
}
