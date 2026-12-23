import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AskChat from "@/components/ask/AskChat";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";

const title = "Check a project";
const description =
  "Type a RERA-registered project, builder or area in Ahmedabad and read what its public records say, with the sources. Free, no sign-in.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/ask" },
  openGraph: { type: "website", url: "/ask", title: `${title} — CRUX`, description, siteName: "CRUX Preview by ComfHutt", locale: "en_IN" },
  twitter: { card: "summary_large_image", title: `${title} — CRUX`, description },
};

/** The chat home. Static: the index and grades load in the browser. */
export default function AskPage() {
  if (!ASK_CHAT_ENABLED) notFound();
  return <AskChat typedQuestions={ASK_TYPED_ENABLED} />;
}
