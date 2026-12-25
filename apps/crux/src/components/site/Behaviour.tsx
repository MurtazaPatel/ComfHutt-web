"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeTag, subscribeLanguage } from "@/lib/ask/language";
import { readChoice, setChoice, watchChoice } from "@/lib/behaviour/choice";
import { mayWatch } from "@/lib/behaviour/rules";
import { pageChanged, startWatching, stopWatching } from "@/lib/behaviour/tool";

/** Proposed words; the founder and the lawyer decide (docs/next/LEGAL_NEEDED.md). */
const WORDS = {
  en: { title: "May we see how you use CRUX?", body: "Clicks, scrolling and page views help us make it easier. Your words, chats and account are never included. PostHog, a company we would use, keeps this in the EU. CRUX works the same if you say no.", yes: "Yes", no: "No", more: "Privacy" },
  gu: { title: "તમે CRUX કેવી રીતે વાપરો છો એ અમે જોઈ શકીએ?", body: "ક્લિક, સ્ક્રોલ અને ખોલેલાં પેજ જોઈને અમે CRUX સરળ બનાવીએ છીએ. તમારા શબ્દો, ચેટ અને એકાઉન્ટ ક્યારેય એમાં નથી. આ માહિતી PostHog નામની કંપની EU માં રાખે છે. ના કહો તો પણ CRUX એવું જ ચાલે છે.", yes: "હા", no: "ના", more: "ગોપનીયતા" },
} as const;

/** Asks once, on a page that would be looked at. Both answers are the same size and one tap. */
export default function Behaviour() {
  const path = usePathname();
  const choice = useSyncExternalStore(watchChoice, readChoice, () => "unknown" as const), language = useSyncExternalStore(subscribeLanguage, activeTag, () => "en" as const);
  useEffect(() => {
    if (choice === "yes") void startWatching().catch(() => {}); // Blocked or no connection: then nothing is seen, and nothing breaks.
    // Until the browser is asked the answer is not known. Stopping then would forget the yes of an earlier page.
    else if (choice !== "unknown") stopWatching();
  }, [choice]);
  useEffect(() => { pageChanged(path); }, [path]);
  if (choice !== null || !mayWatch(path)) return null;
  const t = WORDS[language], button = "inline-flex min-h-11 flex-1 items-center justify-center rounded-[var(--radius-control)] border border-crux-border bg-white px-6 text-[15px] font-semibold text-crux-text-primary hover:border-crux-green-mid sm:flex-none";
  return (
    <section aria-labelledby="behaviour-title" lang={language} className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-[560px] rounded-[var(--radius-panel)] border border-crux-border bg-white p-5 shadow-[var(--shadow-premium-lg)]">
      <h2 id="behaviour-title" className="text-[16px] font-semibold text-crux-text-primary">{t.title}</h2>
      <p className="mt-1.5 text-[14px] leading-6 text-crux-text-secondary">{t.body}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <button type="button" className={button} onClick={() => setChoice("no")}>{t.no}</button>
        <button type="button" className={button} onClick={() => setChoice("yes")}>{t.yes}</button>
        <Link href="/privacy" className="inline-flex min-h-11 items-center px-2 text-[14px] text-crux-green-dark underline underline-offset-4">{t.more}</Link>
      </div>
    </section>
  );
}

/** Changing one's mind is as easy as the first answer. */
export function BehaviourLink({ className }: { className?: string }) {
  return <button type="button" className={className} onClick={() => setChoice(null)}>How we see the site used</button>;
}
