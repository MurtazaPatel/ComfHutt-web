"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { activeTag, subscribeLanguage } from "@/lib/ask/language";
import { live } from "@/lib/live/live";

/** One line from the staff on top of every page. It is on all of them, so it also keeps the reading fresh that the chat uses for its levels. The page moves down by its height; the chat, which fills the window, gets shorter. */
export default function NoticeBar() {
  const { notice } = useSyncExternalStore(live.subscribe, live.get, live.server), [closed, setClosed] = useState("");
  const language = useSyncExternalStore(subscribeLanguage, activeTag, () => "en" as const);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => live.watch(), []);
  const text = notice && (language === "gu" && notice.gu ? notice.gu : notice.en), shown = Boolean(text) && closed !== text;
  useEffect(() => {
    const root = document.documentElement, box = bar.current;
    if (!shown || !box) return;
    const fit = () => root.style.setProperty("--site-notice", `${box.offsetHeight}px`);
    root.dataset.notice = "";
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    return () => { watch.disconnect(); delete root.dataset.notice; root.style.removeProperty("--site-notice"); };
  }, [shown, text]);
  if (!shown || !notice || !text) return null;
  return (
    <div ref={bar} role={notice.tone === "problem" ? "alert" : "status"} className={`fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-3 border-b px-4 py-1 text-[14px] leading-5 ${notice.tone === "problem" ? "border-crux-danger-line bg-crux-danger-tint text-crux-danger-dark" : "border-crux-line bg-crux-green-tint text-crux-ink"}`}>
      <p lang={text === notice.gu ? "gu" : "en"} className="min-w-0 break-words">{text}</p>
      <button type="button" onClick={() => setClosed(text)} className="min-h-11 shrink-0 px-2 font-semibold underline underline-offset-4">{text === notice.gu ? "બંધ કરો" : "Close"}</button>
    </div>
  );
}
