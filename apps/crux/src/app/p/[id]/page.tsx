import type { Metadata } from "next";
import FooterCTA from "@/components/landing/FooterCTA";
import ChatEnglish from "@/components/ask/ChatEnglish";
import { InEnglish } from "@/components/ask/InEnglish";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import PublicProject from "@/components/free-grade/PublicProject";
import { isTrial, markTrial } from "@/lib/ask/trial";
import { en } from "@/lib/ask/words/en";
import { fetchPublicGrade } from "@/lib/fg1-server";
import { namedLetter, projectDescription, projectTitle } from "@/lib/seo/projects";
import { jsonLdText, projectJsonLd } from "@/lib/seo/structured-data";

export const revalidate = 3600;
export const dynamicParams = true;

interface PageProps { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const result = await fetchPublicGrade(id);
  // A trial grade is never put in a link preview or offered to search engines.
  const trial = ASK_CHAT_ENABLED && isTrial(id);
  const stored = "payload" in result ? result.payload : null;
  const payload = stored && trial ? markTrial(stored, en) : stored;
  const name = payload?.project.name || `Project ${id}`;
  const letter = !trial && result.kind === "graded" && payload?.display_mode === "lettered" && payload.grade_letter ? ` · Grade ${payload.grade_letter}` : "";
  const description = payload?.overall.summary || "From stored public records. Not a valuation.";
  // A search result and a shared link are read by different people: the one is looking for this project by name.
  const found = result.kind === "graded" && !trial ? result.payload : null;
  return {
    title: found ? projectTitle(found, namedLetter(found)) : `${name}${letter}`, // The layout adds "— CRUX".
    description: found ? projectDescription(found) : description,
    alternates: { canonical: `/p/${id}` },
    robots: { index: result.kind === "graded" && !trial, follow: true },
    openGraph: {
      type: "website",
      url: `/p/${id}`,
      title: `${name}${letter} — CRUX`,
      description,
      siteName: "CRUX by ComfHutt",
      locale: "en_IN",
    },
    twitter: { card: "summary_large_image", title: `${name}${letter} — CRUX`, description },
  };
}

export default async function PublicGradePage({ params }: PageProps) {
  const { id } = await params;
  const result = await fetchPublicGrade(id);
  // Keyed by project: moving between two shared links starts a fresh chat.
  const payload = "payload" in result ? result.payload : null;
  const records = payload ? [{ id, gradedAt: payload.graded_at, texts: null }] : [];
  const data = result.kind === "graded" && !(ASK_CHAT_ENABLED && isTrial(id)) && (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(projectJsonLd(result.payload)) }} />
  );
  if (ASK_CHAT_ENABLED) return <>{data}<ChatEnglish key={id} initial={{ projectId: id, result }} typedQuestions={ASK_TYPED_ENABLED} records={records} /></>;
  return (
    <>
      {data}
      <InEnglish><PublicProject projectId={id} initialResult={result} /></InEnglish>
      <FooterCTA methodologyVersion={payload?.methodology.version ?? null} methodologyHash={payload?.methodology.hash ?? null} />
    </>
  );
}
