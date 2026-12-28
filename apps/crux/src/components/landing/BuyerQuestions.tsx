import Link from "next/link";
import { GUIDES } from "@/content/guides";
import { faqJsonLd, jsonLdText } from "@/lib/seo/structured-data";

/** What buyers ask before they pay. The answers are in the page from the start, so they open without any script. */
export default function BuyerQuestions() {
  return (
    <section aria-labelledby="buyer-questions" className="crux-frame bg-white py-16 md:py-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(faqJsonLd(GUIDES)) }} />
      <div className="crux-container">
        <h2 id="buyer-questions" className="t-h2 text-center">Before you pay, ask this.</h2>
        <div className="mx-auto mt-10 max-w-3xl overflow-hidden rounded-[var(--radius-panel)] border border-crux-border">
          {GUIDES.map(({ slug, question, answer }, i) => (
            <details key={slug} open={i === 0} className="group border-b border-crux-line bg-white last:border-0">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-6 py-3 [&::-webkit-details-marker]:hidden">
                <h3 className="text-[17px] font-semibold leading-snug">{question}</h3>
                <span aria-hidden className="shrink-0 text-[22px] text-crux-green-dark"><span className="group-open:hidden">+</span><span className="hidden group-open:inline">–</span></span>
              </summary>
              <div className="px-6 pb-4">
                <p className="text-[15px] leading-relaxed text-crux-text-secondary">{answer}</p>
                <Link href={`/guides/${slug}`} className="mt-1 inline-flex min-h-11 items-center text-[15px] font-medium text-crux-green-dark underline underline-offset-4">Read the guide<span className="sr-only">: {question}</span></Link>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
