import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatGujarati from "@/components/ask/ChatGujarati";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import { gu } from "@/lib/ask/words/gu";
import { requireAccount } from "@/lib/auth/require-account";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: gu.mine.settings, robots: { index: false, follow: false } };

/** Settings in Gujarati. Shown at its usual address by next.config.ts. */
export default async function GujaratiSettingsPage() {
  if (!ASK_CHAT_ENABLED) notFound();
  await requireAccount("/ask/settings");
  return <ChatGujarati initialView="settings" typedQuestions={ASK_TYPED_ENABLED} />;
}
