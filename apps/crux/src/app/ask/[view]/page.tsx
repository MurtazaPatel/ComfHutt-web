import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatEnglish from "@/components/ask/ChatEnglish";
import { isKeptView, KEPT_VIEWS } from "@/components/ask/views";
import { en } from "@/lib/ask/words/en";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";

export const dynamicParams = false;
export const metadata: Metadata = { title: en.page.keptTitle, robots: { index: false, follow: true } };

export function generateStaticParams() {
  return ASK_CHAT_ENABLED ? KEPT_VIEWS.map((view) => ({ view })) : [];
}

/** Saved, Compare and My checklist: the same chat, opened on one of its own screens. */
export default async function KeptPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  if (!ASK_CHAT_ENABLED || !isKeptView(view)) notFound();
  return <ChatEnglish initialView={view} typedQuestions={ASK_TYPED_ENABLED} />;
}
