import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatGujarati from "@/components/ask/ChatGujarati";
import { reportFromPath } from "@/components/ask/views";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import { gu } from "@/lib/ask/words/gu";
import { requireAccount } from "@/lib/auth/require-account";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: gu.mine.reports, robots: { index: false, follow: false } };

/** One older result in Gujarati. Shown at its usual address by next.config.ts. */
export default async function GujaratiReportPage({ params }: { params: Promise<{ id: string }> }) {
  const path = `/ask/reports/${(await params).id}`;
  const report = reportFromPath(path);
  if (!ASK_CHAT_ENABLED || !report) notFound();
  await requireAccount(path);
  return <ChatGujarati initialView="reports" initialReport={report} typedQuestions={ASK_TYPED_ENABLED} />;
}
