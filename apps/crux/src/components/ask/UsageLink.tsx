"use client";

import { createContext, useContext } from "react";
import { CHAT_HOME } from "@/config/ask";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";
import { plainClick } from "./Sidebar";

/** Opens the page inside the chat, so that a conversation nobody saved is still there on the way back. */
export const OpenUsage = createContext<(() => void) | null>(null);

export function UsageLink({ className, role, onOpen }: { className?: string; role?: "menuitem"; onOpen?: () => void }) {
  const t = useWords();
  const open = useContext(OpenUsage);
  if (!open) return null;
  return (
    // A plain address, for a new tab. A click stays in the chat.
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a href={`${CHAT_HOME}/usage`} role={role} onClick={(event) => { if (!plainClick(event)) return; event.preventDefault(); onOpen?.(); open(); }} className={cn("text-[13px] font-medium leading-5 text-crux-green-dark underline-offset-4 hover:underline", className)}>
      {t.usage.title}
    </a>
  );
}
