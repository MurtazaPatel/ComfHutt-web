import Link from "next/link";
import { CGM21_CHECKS } from "@/content/cgm21";

export default function SevenChecks() {
  return (
    <section id="features" className="crux-frame bg-crux-bg-primary py-16 md:py-24" aria-labelledby="seven-checks-title">
      <div className="crux-container">
        <div className="mx-auto max-w-2xl text-center">
          <p className="t-eyebrow text-crux-green-dark">CGM-2.1 · L D B C X P Z</p>
          <h2 id="seven-checks-title" className="t-h2 mt-4">Seven checks. No hidden score.</h2>
          <p className="t-lead mx-auto mt-5 max-w-[52ch] text-crux-text-secondary">Each check tells you what the record says, why it matters and where it came from. Missing evidence is named, never guessed.</p>
        </div>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-[var(--radius-panel)] border border-crux-border bg-crux-border md:grid-cols-2 lg:grid-cols-3">
          {CGM21_CHECKS.map((check) => (
            <li key={check.code} className="bg-white p-6 md:p-7">
              <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-crux-green-tint font-mono text-[15px] font-semibold text-crux-green-dark">{check.code}</span>
              <h3 className="t-h3 mt-5">{check.plain}</h3>
              <p className="mt-3 text-[14px] leading-relaxed text-crux-text-secondary">{check.body}</p>
            </li>
          ))}
          <li className="surface-ink flex flex-col justify-between p-6 md:p-7">
            <div><p className="t-eyebrow text-crux-mint">Glass box</p><h3 className="t-h3 mt-4 text-crux-ink-text">Read the method yourself.</h3><p className="mt-3 text-[14px] leading-relaxed text-crux-ink-muted">Safety and Worth appear separately. Every grade carries its method version, hash and record date.</p></div>
            <Link href="/methodology" className="mt-6 inline-flex min-h-11 items-center font-medium text-crux-mint underline underline-offset-4">Read the methodology</Link>
          </li>
        </ol>
      </div>
    </section>
  );
}
