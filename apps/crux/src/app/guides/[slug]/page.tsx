import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate } from "@/components/fg1/format";
import ReadingPage, { PAGE_TITLE } from "@/components/guides/ReadingPage";
import RealExample from "@/components/guides/RealExample";
import { gradeHref } from "@/config/ask";
import { GUIDES, type GuideSection } from "@/content/guides";
import { en } from "@/lib/ask/words/en";
import { guideJsonLd } from "@/lib/seo/structured-data";

export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => {
  const { slug } = await params;
  return GUIDES.find((guide) => guide.slug === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const guide = await find(props);
  if (!guide) return {};
  const { searchTitle: title, description } = guide;
  const url = `/guides/${guide.slug}`;
  const images = ["/opengraph-image"];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", url, title, description, siteName: "CRUX by ComfHutt", locale: "en_IN", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

function Section({ section: { heading, text, steps, list } }: { section: GuideSection }) {
  const items = steps ?? list;
  const List = steps ? "ol" : "ul";
  return (
    <section className="mt-10">
      <h2 className="text-[24px] font-bold tracking-[-0.02em] md:text-[28px]">{heading}</h2>
      {text?.map((paragraph) => <p key={paragraph} className="mt-4 text-[16px] leading-[1.7] text-crux-text-secondary md:text-[17px]">{paragraph}</p>)}
      {items && (
        <List role="list" className="mt-5 overflow-hidden rounded-[var(--radius-card)] border border-crux-border bg-white">
          {items.map((item, i) => (
            <li key={item} className="flex gap-4 border-b border-crux-line p-4 last:border-0 md:p-5">
              {steps
                ? <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-crux-green-tint font-mono text-[13px] font-semibold text-crux-green-dark">{i + 1}</span>
                : <span aria-hidden className="mt-2.5 size-2 shrink-0 rounded-full bg-crux-green" />}
              <span className="min-w-0 text-[16px] leading-[1.6] text-crux-text-primary">{item}</span>
            </li>
          ))}
        </List>
      )}
    </section>
  );
}

/** One question a buyer asks: the whole answer first, then the steps, and the same thing on a real project. */
export default async function GuidePage(props: Props) {
  const guide = await find(props);
  if (!guide) notFound();
  const [first, ...rest] = guide.sections;
  return (
    <ReadingPage data={guideJsonLd(guide)}>
      <article className="mx-auto w-full max-w-[720px] px-5">
        <h1 className={PAGE_TITLE}>{guide.question}</h1>
        <p className="mt-6 rounded-[var(--radius-panel)] border border-crux-green/25 bg-crux-green-tint p-6 text-[18px] leading-[1.6] text-crux-green-deep md:p-7 md:text-[20px]">{guide.answer}</p>
        {first && <Section section={first} />}
        {guide.example && <RealExample {...guide.example} />}
        {rest.map((section) => <Section key={section.heading} section={section} />)}

        <div className="mt-10 rounded-[var(--radius-panel)] border border-crux-border bg-white p-6 md:p-7">
          <p className="t-h3">Have a project in mind?</p>
          <p className="mt-2 text-[15px] text-crux-text-secondary">Type its name and see what the public records say. Free, no sign-in.</p>
          <Link href={gradeHref()} className="btn-crux mt-5 min-h-12 px-6">Check my project</Link>
        </div>

        <nav aria-labelledby="more-guides" className="mt-10">
          <h2 id="more-guides" className="text-[17px] font-semibold">More guides</h2>
          <ul className="mt-2">
            {GUIDES.filter(({ slug }) => slug !== guide.slug).map(({ slug, short }) => (
              <li key={slug}><Link href={`/guides/${slug}`} className="inline-flex min-h-11 items-center font-medium text-crux-green-dark underline underline-offset-4">{short}</Link></li>
            ))}
          </ul>
        </nav>

        <p className="mt-10 text-[13px] leading-relaxed text-crux-text-secondary">
          Sources: {guide.sources.map(({ label, href }, i) => <span key={href}>{i > 0 && " · "}<a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{label}</a></span>)}. Checked on {formatDate(guide.checkedOn, en)}. General information, not legal advice.
        </p>
      </article>
    </ReadingPage>
  );
}
