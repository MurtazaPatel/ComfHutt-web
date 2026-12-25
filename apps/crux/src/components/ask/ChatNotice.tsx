"use client";

import { X } from "lucide-react";
import { useWords } from "@/lib/ask/words";
import type { Notice } from "./chat-parts";

/** The notice at the top. The status region is always there, so what arrives in it is read out. */
export function ChatNotice({ notice, onClose }: { notice: Notice | null; onClose: () => void }) {
  const t = useWords();
  return (
    <div role="status" className="pointer-events-none absolute inset-x-0 top-16 z-30 flex justify-center px-4">
      {notice && (
        <div className="ask-in pointer-events-auto flex max-w-full items-center gap-1 rounded-[22px] border border-crux-border bg-white py-0.5 pl-5 pr-1 text-[14px] leading-5 text-crux-text-primary shadow-[var(--shadow-premium-md)]">
          <span className="min-w-0 break-words py-2">{notice.text}</span>
          {notice.action && <button type="button" onClick={() => { notice.action?.run(); onClose(); }} className="min-h-11 shrink-0 rounded-full px-3 font-medium text-crux-green-dark hover:bg-crux-green-tint focus-visible:rounded-full">{notice.action.label}</button>}
          <button type="button" onClick={onClose} aria-label={t.common.dismiss} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-crux-text-secondary hover:bg-crux-bg-secondary focus-visible:rounded-full"><X aria-hidden size={16} /></button>
        </div>
      )}
    </div>
  );
}
