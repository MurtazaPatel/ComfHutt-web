"use client";

import type { RecordTexts } from "@/lib/ask/texts";
import { en } from "@/lib/ask/words/en";
import AskChat, { type AskChatProps } from "./AskChat";
import { ChatLanguage } from "./ChatLanguage";

export default function ChatEnglish({ records = [], ...chat }: AskChatProps & { records?: RecordTexts[] }) {
  return <ChatLanguage first={en} records={records}><AskChat {...chat} /></ChatLanguage>;
}
