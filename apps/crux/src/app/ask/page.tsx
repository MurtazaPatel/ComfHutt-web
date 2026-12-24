import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatEnglish from "@/components/ask/ChatEnglish";
import { readHome } from "@/lib/ask/home";
import { en } from "@/lib/ask/words/en";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";

const { chatTitle: title, chatDescription: description } = en.page;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/ask" },
  openGraph: { type: "website", url: "/ask", title: `${title} — CRUX`, description, siteName: "CRUX Preview by ComfHutt", locale: "en_IN" },
  twitter: { card: "summary_large_image", title: `${title} — CRUX`, description },
};

export const revalidate = 3600;

/** The chat home. Stored, with its projects and starting points already in it; the index loads in the browser. */
export default async function AskPage() {
  if (!ASK_CHAT_ENABLED) notFound();
  const home = await readHome("en");
  return <ChatEnglish typedQuestions={ASK_TYPED_ENABLED} home={home} records={home?.records} />;
}
