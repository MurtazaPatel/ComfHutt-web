import { ASK_CHAT_ENABLED, gradeHref } from "@/config/ask";
import Link from "next/link";
import { LEGAL } from "@/config/legal";
import { BehaviourLink } from "@/components/site/Behaviour";
import { BEHAVIOUR_ENABLED } from "@/lib/behaviour/rules";
import FooterMark from "@/components/landing/FooterMark";

interface FooterCTAProps {
  methodologyVersion?: string | null;
  methodologyHash?: string | null;
}

const LINK_CLASS =
  "inline-flex min-h-11 items-center py-1 text-[14px] text-crux-text-secondary underline-offset-4 hover:text-crux-text-primary hover:underline motion-reduce:transition-none";

/** Public launch footer: plain limits, real credits and no legacy scoring CTA. */
export default function FooterCTA({ methodologyVersion, methodologyHash }: FooterCTAProps) {
  return (
    <footer className="border-t border-crux-line bg-white">
      <div className="crux-container py-12 md:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <Link href="/" className="inline-flex min-h-11 items-center text-[24px] font-bold tracking-[-0.03em] text-crux-text-primary">
              CRUX
            </Link>
            <p className="mt-2 max-w-[34ch] text-[14px] leading-relaxed text-crux-text-secondary">
              The crux of any property in minutes. {ASK_CHAT_ENABLED ? "CRUX covers Ahmedabad today." : "CRUX covers Ahmedabad today, with more cities every week."}
            </p>
            <p className="mt-4 text-[13px] text-crux-text-muted">© 2026 ComfHutt Technologies Pvt. Ltd.</p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-8">
            <div>
              <h2 className="t-eyebrow text-crux-text-muted">Product</h2>
              <ul className="mt-3 space-y-1">
                <li><Link className={LINK_CLASS} href={gradeHref()}>Find a project</Link></li>
                <li><Link className={LINK_CLASS} href="/projects">Graded projects</Link></li>
                <li><Link className={LINK_CLASS} href="/guides">Buyer guides</Link></li>
                <li><Link className={LINK_CLASS} href="/#how-it-works">How it works</Link></li>
                <li><Link className={LINK_CLASS} href="/#pricing">Pricing</Link></li>
                <li><Link className={LINK_CLASS} href="/methodology">Methodology</Link></li>
              </ul>
            </div>
            <div>
              <h2 className="t-eyebrow text-crux-text-muted">Legal</h2>
              <ul className="mt-3 space-y-1">
                <li><Link className={LINK_CLASS} href="/disclaimer">Clear Limits</Link></li>
                <li><Link className={LINK_CLASS} href="/terms">Terms of Use</Link></li>
                <li><Link className={LINK_CLASS} href="/privacy">Privacy Policy</Link></li>
                <li><Link className={LINK_CLASS} href="/dispute">Dispute a grade</Link></li>
                {BEHAVIOUR_ENABLED && <li><BehaviourLink className={LINK_CLASS} /></li>}
              </ul>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <h2 className="t-eyebrow text-crux-text-muted">Contact</h2>
              <ul className="mt-3 space-y-1">
                <li><Link className={LINK_CLASS} href="/contact">Contact page</Link></li>
                <li><a className={`${LINK_CLASS} break-all`} href={`mailto:${LEGAL.supportEmail}`}>{LEGAL.supportEmail}</a></li>
                <li><a className={`${LINK_CLASS} break-all`} href={`mailto:${LEGAL.grievanceEmail}`}>{LEGAL.grievanceEmail}</a></li>
              </ul>
            </div>
          </nav>
        </div>

        <section aria-labelledby="clear-limits" className="mt-12 border-t border-crux-line pt-8">
          <h2 id="clear-limits" className="text-[15px] font-semibold text-crux-text-primary">Clear Limits</h2>
          <div className="mt-4 grid gap-5 text-[13px] leading-relaxed text-crux-text-secondary md:grid-cols-2">
            <p>
              <strong className="text-crux-text-primary">Not a valuation.</strong> A CRUX grade is our opinion from the records we could read on the date shown. It is not investment advice, a legal opinion, a title search, a site inspection or a promise that a project is safe to buy.
            </p>
            <p>
              Records can be missing, old or wrong. We say “not assessed” or “coming soon” instead of guessing. Check the source documents and use your own lawyer, chartered accountant and technical adviser before making a decision.
            </p>
          </div>
          <p className="mt-5 max-w-[85ch] text-[13px] leading-relaxed text-crux-text-secondary">
            CRUX is independent. It is not affiliated with or endorsed by GujRERA, any court, government body, developer or listing portal. Something look wrong? <Link href="/dispute" className="inline-flex min-h-11 items-center font-medium text-crux-green-dark underline underline-offset-2">Tell us through the correction process</Link>.
          </p>
        </section>

        <section aria-labelledby="data-credits" className="mt-8 border-t border-crux-line pt-6">
          <h2 id="data-credits" className="t-eyebrow text-crux-text-muted">Data credits</h2>
          <p className="mt-3 max-w-[95ch] text-[12px] leading-relaxed text-crux-text-muted">
            Source: GujRERA public records · RERA Appellate Tribunal case list · Indian High Court Judgments open dataset (CC-BY-4.0, AWS Open Data) · IBBI public announcements · City list of town planning schemes · Includes data from Google Maps. Each grade names the sources actually used for that project.
          </p>
          {methodologyVersion && methodologyHash && (
            <p className="mt-3 font-mono text-[11px] text-crux-text-muted">Method {methodologyVersion} · {methodologyHash}</p>
          )}
        </section>
      </div>
      <FooterMark />
    </footer>
  );
}
