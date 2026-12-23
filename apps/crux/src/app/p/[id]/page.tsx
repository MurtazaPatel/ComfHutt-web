import type { Metadata } from "next";
import FooterCTA from "@/components/landing/FooterCTA";
import AskChat from "@/components/ask/AskChat";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import PublicProject from "@/components/free-grade/PublicProject";
import { fetchPublicGrade } from "@/lib/fg1-server";

export const revalidate = 3600;
export const dynamicParams = true;

interface PageProps { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const result = await fetchPublicGrade(id);
  const payload = "payload" in result ? result.payload : null;
  const name = payload?.project.name || `Project ${id}`;
  const letter = result.kind === "graded" && payload?.display_mode === "lettered" && payload.grade_letter ? ` · Grade ${payload.grade_letter}` : "";
  const description = payload?.overall.summary || "CRUX Preview from stored public records. Preview, not a valuation.";
  return {
    title: `${name}${letter} — CRUX Preview`,
    description,
    alternates: { canonical: `/p/${id}` },
    robots: { index: result.kind === "graded", follow: true },
    openGraph: {
      type: "website",
      url: `/p/${id}`,
      title: `${name}${letter} — CRUX Preview`,
      description,
      siteName: "CRUX Preview by ComfHutt",
      locale: "en_IN",
    },
    twitter: { card: "summary_large_image", title: `${name}${letter} — CRUX Preview`, description },
  };
}

export default async function PublicGradePage({ params }: PageProps) {
  const { id } = await params;
  const result = await fetchPublicGrade(id);
  // Keyed by project: moving between two shared links starts a fresh chat.
  if (ASK_CHAT_ENABLED) return <AskChat key={id} initial={{ projectId: id, result }} typedQuestions={ASK_TYPED_ENABLED} />;
  const payload = "payload" in result ? result.payload : null;
  return (
    <>
      <PublicProject projectId={id} initialResult={result} />
      <FooterCTA methodologyVersion={payload?.methodology.version ?? null} methodologyHash={payload?.methodology.hash ?? null} />
    </>
  );
}
