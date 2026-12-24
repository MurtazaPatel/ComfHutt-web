import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatEnglish from "@/components/ask/ChatEnglish";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import { en } from "@/lib/ask/words/en";
import { requireAccount } from "@/lib/auth/require-account";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: en.mine.settings, robots: { index: false, follow: false } };

/** Settings. The name and email are read in the browser for the confirmed account. They are not in this page. */
export default async function SettingsPage() {
  if (!ASK_CHAT_ENABLED) notFound();
  await requireAccount("/ask/settings");
  return <ChatEnglish initialView="settings" typedQuestions={ASK_TYPED_ENABLED} />;
}
