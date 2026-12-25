"use client";

import type { RecordTexts } from "@/lib/ask/texts";
import { gu } from "@/lib/ask/words/gu";
import AskChat, { type AskChatProps } from "./AskChat";
import { ChatLanguage } from "./ChatLanguage";

export default function ChatGujarati({ records = [], ...chat }: AskChatProps & { records?: RecordTexts[] }) {
  return <ChatLanguage first={gu} records={records}><AskChat {...chat} /></ChatLanguage>;
}
