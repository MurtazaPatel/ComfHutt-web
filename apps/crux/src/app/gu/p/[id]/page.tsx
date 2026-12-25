import { notFound } from "next/navigation";
import ChatGujarati from "@/components/ask/ChatGujarati";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";
import { fetchPublicGrade, fetchPublicTexts } from "@/lib/fg1-server";

/** The name, the letter and what may be indexed are said in one place for both languages. */
export { generateMetadata } from "@/app/p/[id]/page";

export const revalidate = 3600;
export const dynamicParams = true;

/** A project in Gujarati. Shown at /p/<id> by next.config.ts, with its stored sentences already in Gujarati. */
export default async function GujaratiProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ASK_CHAT_ENABLED) notFound();
  const result = await fetchPublicGrade(id);
  const payload = "payload" in result ? result.payload : null;
  const records = payload ? [{ id, gradedAt: payload.graded_at, texts: await fetchPublicTexts(id, payload.graded_at) }] : [];
  return <ChatGujarati key={id} initial={{ projectId: id, result }} typedQuestions={ASK_TYPED_ENABLED} records={records} />;
}
