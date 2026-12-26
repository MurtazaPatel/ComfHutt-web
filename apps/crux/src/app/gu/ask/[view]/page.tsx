import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatGujarati from "@/components/ask/ChatGujarati";
import { isKeptView, isOpenView, KEPT_VIEWS, OPEN_VIEWS } from "@/components/ask/views";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import { gu } from "@/lib/ask/words/gu";

export const dynamicParams = false;
export async function generateMetadata({ params }: { params: Promise<{ view: string }> }): Promise<Metadata> {
  return { title: (await params).view === "usage" ? gu.usage.title : gu.page.keptTitle, robots: { index: false, follow: true } };
}

export function generateStaticParams() {
  return ASK_CHAT_ENABLED ? [...KEPT_VIEWS, ...OPEN_VIEWS].map((view) => ({ view })) : [];
}

/** Saved, Compare, My checklist and Your questions in Gujarati. Shown at their usual addresses by next.config.ts. */
export default async function GujaratiKeptPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  if (!ASK_CHAT_ENABLED || !(isKeptView(view) || (isOpenView(view) && ASK_TYPED_ENABLED))) notFound();
  return <ChatGujarati initialView={view} typedQuestions={ASK_TYPED_ENABLED} />;
}
