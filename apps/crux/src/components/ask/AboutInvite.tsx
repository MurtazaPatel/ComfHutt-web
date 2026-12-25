"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import type { AboutStore } from "@/lib/ask/about-me";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";

/** On screen this long, it has been seen, and is not shown again on any device. The questions stay in Settings. */
const SEEN_MS = 10_000;

/** For someone who already had an account: one small line, once. */
export function AboutInvite({ store, onOpen, onClose, className }: { store: AboutStore; onOpen: () => void; onClose: () => void; className?: string }) {
  const t = useWords();
  useEffect(() => {
    const timer = setTimeout(() => { if (!document.hidden) void store.save({ seen: true }); }, SEEN_MS);
    return () => clearTimeout(timer);
  }, [store]);
  return (
    <div role="note" className={cn("ask-in flex items-center gap-1 rounded-[var(--radius-card)] bg-crux-green-tint py-0.5 pl-4 pr-1 text-[14px] leading-5 text-crux-green-deep", className)}>
      <p className="min-w-0 flex-1 py-2.5">{t.about.invite}{" "}
        <button type="button" onClick={onOpen} className="-my-2 inline-block touch-manipulation py-2 font-medium text-crux-green-dark underline underline-offset-4">{t.about.inviteOpen}</button>
      </p>
      <button type="button" onClick={() => { void store.save({ seen: true }); onClose(); }} aria-label={t.common.dismiss} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/60 focus-visible:rounded-full"><X aria-hidden size={16} /></button>
    </div>
  );
}
