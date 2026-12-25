import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatGujarati from "@/components/ask/ChatGujarati";
import { chatFromPath } from "@/components/ask/views";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import { gu } from "@/lib/ask/words/gu";
import { requireAccount } from "@/lib/auth/require-account";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: gu.chats.title, robots: { index: false, follow: false } };

/** One saved chat in Gujarati. Shown at its usual address by next.config.ts. */
export default async function GujaratiChatPage({ params }: { params: Promise<{ id: string }> }) {
  const path = `/ask/chats/${(await params).id}`;
  const chat = chatFromPath(path);
  if (!ASK_CHAT_ENABLED || !chat) notFound();
  await requireAccount(path);
  return <ChatGujarati initialView="chats" initialChat={chat} typedQuestions={ASK_TYPED_ENABLED} />;
}
