import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatGujarati from "@/components/ask/ChatGujarati";
import { isKeptView, KEPT_VIEWS } from "@/components/ask/views";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import { gu } from "@/lib/ask/words/gu";

export const dynamicParams = false;
export const metadata: Metadata = { title: gu.page.keptTitle, robots: { index: false, follow: true } };

export function generateStaticParams() {
  return ASK_CHAT_ENABLED ? KEPT_VIEWS.map((view) => ({ view })) : [];
}

/** Saved, Compare and My checklist in Gujarati. Shown at their usual addresses by next.config.ts. */
export default async function GujaratiKeptPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  if (!ASK_CHAT_ENABLED || !isKeptView(view)) notFound();
  return <ChatGujarati initialView={view} typedQuestions={ASK_TYPED_ENABLED} />;
}
