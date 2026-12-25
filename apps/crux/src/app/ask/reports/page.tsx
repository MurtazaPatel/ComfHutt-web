import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatEnglish from "@/components/ask/ChatEnglish";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import { en } from "@/lib/ask/words/en";
import { requireAccount } from "@/lib/auth/require-account";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: en.mine.reports, robots: { index: false, follow: false } };

/** Reports: the results someone got before, read in the browser for the confirmed account. None of it is in this page. */
export default async function ReportsPage() {
  if (!ASK_CHAT_ENABLED) notFound();
  await requireAccount("/ask/reports");
  return <ChatEnglish initialView="reports" typedQuestions={ASK_TYPED_ENABLED} />;
}
