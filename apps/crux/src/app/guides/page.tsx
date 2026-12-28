import type { Metadata } from "next";
import Link from "next/link";
import ReadingPage, { PAGE_TITLE } from "@/components/guides/ReadingPage";
import { SITE_URL } from "@/config/site";
import { GUIDES } from "@/content/guides";
import { breadcrumbs } from "@/lib/seo/structured-data";

const title = "Guides for buying a flat in Ahmedabad";
const description = "Short, plain guides for buying a flat in Ahmedabad: the token, GujRERA, possession dates, BU permission and the papers for a ready home.";
const images = ["/opengraph-image"];

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/guides" },
  openGraph: { type: "website", url: "/guides", title, description, siteName: "CRUX by ComfHutt", locale: "en_IN", images },
  twitter: { card: "summary_large_image", title, description, images },
};

const STAGE = { building: "Still being built", ready: "Ready to move in", both: "Any flat" } as const;

export default function GuidesPage() {
  return (
    <ReadingPage data={breadcrumbs(["Buyer guides", `${SITE_URL}/guides`])}>
      <div className="crux-container max-w-4xl">
        <h1 className={PAGE_TITLE}>Buying a flat in Ahmedabad? Start here.</h1>
        <p className="t-lead mt-4 max-w-[60ch] text-crux-text-secondary">One question on each page, with the answer first.</p>
        <ul className="mt-9 overflow-hidden rounded-[var(--radius-panel)] border border-crux-border bg-white">
          {GUIDES.map(({ slug, stage, question }) => (
            <li key={slug} className="border-b border-crux-line last:border-0">
              <Link href={`/guides/${slug}`} className="flex items-center justify-between gap-5 p-5 md:p-6">
                <span>
                  <span className="block text-[14px] text-crux-text-secondary">{STAGE[stage]}</span>
                  <span className="mt-1 block text-[19px] font-semibold leading-snug tracking-[-0.01em]">{question}</span>
                </span>
                <span aria-hidden className="shrink-0 text-crux-green-dark">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </ReadingPage>
  );
}
