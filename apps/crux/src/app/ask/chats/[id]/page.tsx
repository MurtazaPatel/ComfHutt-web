import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatEnglish from "@/components/ask/ChatEnglish";
import { chatFromPath } from "@/components/ask/views";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import { en } from "@/lib/ask/words/en";
import { requireAccount } from "@/lib/auth/require-account";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: en.chats.title, robots: { index: false, follow: false } };

/** One saved chat. The page holds none of it: the browser reads it for the confirmed account. */
export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const path = `/ask/chats/${(await params).id}`;
  const chat = chatFromPath(path);
  if (!ASK_CHAT_ENABLED || !chat) notFound();
  await requireAccount(path);
  return <ChatEnglish initialView="chats" initialChat={chat} typedQuestions={ASK_TYPED_ENABLED} />;
}
