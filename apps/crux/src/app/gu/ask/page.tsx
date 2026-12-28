import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ChatGujarati from "@/components/ask/ChatGujarati";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import { readHome } from "@/lib/ask/home";
import { gu } from "@/lib/ask/words/gu";

const { chatTitle: title, chatDescription: description } = gu.page;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/ask" },
  openGraph: { type: "website", url: "/ask", title: `${title} — CRUX`, description, siteName: "CRUX by ComfHutt", locale: "gu_IN", images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title: `${title} — CRUX`, description },
};

export const revalidate = 3600;

/** /ask in Gujarati. Nobody opens this address: next.config.ts shows it at /ask to those who read Gujarati. */
export default async function GujaratiAskPage() {
  if (!ASK_CHAT_ENABLED) notFound();
  const home = await readHome("gu");
  return <ChatGujarati typedQuestions={ASK_TYPED_ENABLED} home={home} records={home?.records} />;
}
