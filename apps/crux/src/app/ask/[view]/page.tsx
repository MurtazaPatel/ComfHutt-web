import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatEnglish from "@/components/ask/ChatEnglish";
import { isKeptView, isOpenView, KEPT_VIEWS, OPEN_VIEWS } from "@/components/ask/views";
import { en } from "@/lib/ask/words/en";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";

export const dynamicParams = false;
export async function generateMetadata({ params }: { params: Promise<{ view: string }> }): Promise<Metadata> {
  return { title: (await params).view === "usage" ? en.usage.title : en.page.keptTitle, robots: { index: false, follow: true } };
}

export function generateStaticParams() {
  return ASK_CHAT_ENABLED ? [...KEPT_VIEWS, ...OPEN_VIEWS].map((view) => ({ view })) : [];
}

/** Saved, Compare, My checklist and Your questions: the same chat, opened on one of its own screens. */
export default async function KeptPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  if (!ASK_CHAT_ENABLED || !(isKeptView(view) || (isOpenView(view) && ASK_TYPED_ENABLED))) notFound();
  return <ChatEnglish initialView={view} typedQuestions={ASK_TYPED_ENABLED} />;
}
