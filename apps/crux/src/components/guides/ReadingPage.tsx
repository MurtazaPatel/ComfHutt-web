import CountVisit from "@/components/site/CountVisit";
import Link from "next/link";
import type { ReactNode } from "react";
import FooterCTA from "@/components/landing/FooterCTA";
import { gradeHref } from "@/config/ask";
import { jsonLdText } from "@/lib/seo/structured-data";

/** The frame of the buyer guides and the project list: a plain bar, the page, and the site's footer. */
export default function ReadingPage({ data, children }: { data: unknown; children: ReactNode }) {
  return (
    <>
      <CountVisit />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(data) }} />
      <header className="border-b border-crux-line bg-white">
        <div className="crux-container flex min-h-16 items-center justify-between">
          <Link href="/" className="inline-flex min-h-11 items-center text-[22px] font-bold tracking-[-0.03em]">CRUX</Link>
          <Link href={gradeHref()} className="btn-crux btn-crux--sm min-h-11">Check a project</Link>
        </div>
      </header>
      <main className="flex-1 bg-crux-bg-primary py-10 md:py-16">{children}</main>
      <FooterCTA />
    </>
  );
}

export const PAGE_TITLE = "text-balance text-[32px] font-bold leading-[1.08] tracking-[-0.03em] md:text-[46px]";
