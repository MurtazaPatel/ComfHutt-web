"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { activeTag, subscribeLanguage } from "@/lib/ask/language";
import { readNotice, type SiteNotice } from "@/lib/live/notice";

/** With the server's own ten seconds, a page that is open shows a change within half a minute. */
const EVERY_MS = 20_000;

/** One line from the staff on top of every page. The page moves down by its height; the chat, which fills the window, gets shorter. */
export default function NoticeBar() {
  const [notice, setNotice] = useState<SiteNotice | null>(null), [closed, setClosed] = useState("");
  const language = useSyncExternalStore(subscribeLanguage, activeTag, () => "en" as const);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const stop = new AbortController();
    const look = async () => {
      if (document.hidden) return;
      const now = await readNotice(stop.signal);
      if (!stop.signal.aborted && now !== undefined) setNotice((old) => (JSON.stringify(old) === JSON.stringify(now) ? old : now));
    };
    void look();
    const timer = setInterval(() => void look(), EVERY_MS);
    const back = () => void look();
    document.addEventListener("visibilitychange", back);
    return () => { stop.abort(); clearInterval(timer); document.removeEventListener("visibilitychange", back); };
  }, []);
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
