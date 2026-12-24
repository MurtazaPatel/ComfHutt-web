"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";

export const QUIET_ACTION = "inline-flex min-h-11 touch-manipulation items-center gap-2 rounded-full px-3 text-[13px] font-medium text-crux-text-secondary hover:bg-crux-bg-secondary hover:text-crux-text-primary focus-visible:rounded-full";

export function CopyButton({ text, label, className, outline = false }: { text: string; label: string; className?: string; outline?: boolean }) {
  const t = useWords();
  const [state, setState] = useState<"ready" | "copied" | "failed">("ready");
  useEffect(() => {
    if (state === "ready") return;
    const timer = setTimeout(() => setState("ready"), 2400);
    return () => clearTimeout(timer);
  }, [state]);
  const Icon = state === "copied" ? Check : Copy;
  return (
    <button type="button" onClick={() => { void Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => setState("copied"), () => setState("failed")); }} className={cn(outline ? "btn-crux btn-crux--outline" : QUIET_ACTION, className)}>
      <Icon aria-hidden size={15} /><span aria-live="polite">{state === "copied" ? t.answer.copied : state === "failed" ? t.answer.copyFailed : label}</span>
    </button>
  );
}
