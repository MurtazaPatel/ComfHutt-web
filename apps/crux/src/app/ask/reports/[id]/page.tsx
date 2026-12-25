import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatEnglish from "@/components/ask/ChatEnglish";
import { reportFromPath } from "@/components/ask/views";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import { en } from "@/lib/ask/words/en";
import { requireAccount } from "@/lib/auth/require-account";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: en.mine.reports, robots: { index: false, follow: false } };

/** One older result. Which one it is, and whether it is theirs, is settled in the browser with the account's own list. */
export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const path = `/ask/reports/${(await params).id}`;
  const report = reportFromPath(path);
  if (!ASK_CHAT_ENABLED || !report) notFound();
  await requireAccount(path);
  return <ChatEnglish initialView="reports" initialReport={report} typedQuestions={ASK_TYPED_ENABLED} />;
}
