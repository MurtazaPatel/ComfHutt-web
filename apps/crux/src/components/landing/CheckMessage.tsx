"use client";

import Link from "next/link";
import { Check, CircleHelp, GitCompareArrows } from "lucide-react";
import { CHAT_HOME } from "@/config/ask";
import { usePlayedOnce } from "@/hooks/usePlayedOnce";
import { handOff } from "@/lib/ask/handoff";

const RESULTS = {
  differs: { text: "Different from the filing", Icon: GitCompareArrows, tone: "text-crux-warning", mark: "bg-crux-warning/15" },
  matches: { text: "Same as the filing", Icon: Check, tone: "text-crux-green-dark", mark: "bg-crux-green-tint" },
  not_on_record: { text: "Not in our records", Icon: CircleHelp, tone: "text-crux-text-secondary", mark: "bg-crux-bg-secondary" },
} as const;

/** A made-up message about the made-up project of the example report. The results are what the chat's own check gives for it, shortened. */
const CLAIMS: { said: string; after?: string; told: string; result: keyof typeof RESULTS; label: string; answer: string }[] = [
  { said: "Possession December 2027", told: "December 2027", result: "differs", label: "The filing says", answer: "30 June 2028" },
  { said: "80% booked", after: ", hurry!", told: "80% booked", result: "differs", label: "The filing says", answer: "26 of 64 units booked (41%)" },
  { said: "74% work complete", told: "74% work complete", result: "matches", label: "The filing says", answer: "74% of the construction finished" },
  { said: "All permissions in place", told: "All permissions in place", result: "not_on_record", label: "What to do", answer: "Ask to see the permission, with its number and date" },
];

/** One claim after the other: it is marked in the message, then its result arrives beside it. */
const turn = (index: number, after = 0) => ({ transitionDelay: `${0.3 + index * 0.6 + after}s` });

/** What a broker writes, set beside what the builder filed. The button opens the same check in the chat. */
export default function CheckMessage() {
  // Two halves, each played when it is seen: on a phone the results stand a screen below the message.
  const { ref: message, play: marking } = usePlayedOnce<HTMLDivElement>(0.3);
  const { ref: results, play: finding } = usePlayedOnce<HTMLDivElement>(0.2);
  return (
    <section aria-labelledby="check-message" className="crux-frame bg-linear-to-b from-crux-green-tint to-white py-16 text-crux-text-primary md:py-24">
      <div className="crux-container grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-16">
        <div>
          <h2 id="check-message" className="t-h2">The broker sent a message. Check it.</h2>
          <p className="t-lead mt-4 max-w-[44ch] text-crux-text-secondary">Paste it into CRUX. Each claim is put beside what the builder filed with RERA.</p>
          <div ref={message} data-play={marking} className="mt-7 rounded-[var(--radius-panel)] bg-crux-green/15 p-4 sm:p-5">
            <div className="max-w-[380px] rounded-[4px_18px_18px_18px] bg-white px-4 pb-2.5 pt-3 shadow-[var(--shadow-premium-sm)]">
              <p className="text-[14px] font-semibold text-crux-text-secondary">Broker</p>
              <p className="mt-1 text-[17px] leading-[1.75] sm:text-[18px]">
                Namuna Heights, best flats!
                {CLAIMS.map(({ said, after }, index) => (
                  <span key={said}><br /><mark className="claim-mark" style={turn(index)}>{said}</mark>{after}</span>
                ))}
              </p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
            {/* Only a move within this tab carries the wish along. A new tab simply opens the chat. */}
            <Link href={CHAT_HOME} onNavigate={() => handOff({ claim: true })} className="btn-crux">Check a message</Link>
            <p className="text-[14px] text-crux-text-secondary">For projects CRUX has graded.</p>
          </div>
        </div>
        <div>
          <div ref={results} data-play={finding} className="overflow-hidden rounded-[var(--radius-panel)] bg-white shadow-[var(--shadow-premium-lg)]">
            <h3 className="surface-ink px-5 py-3.5 text-[16px] font-semibold sm:px-6">What CRUX found</h3>
            <ul role="list" className="divide-y divide-crux-line">
              {CLAIMS.map(({ told, result, label, answer }, index) => {
                const { text, Icon, tone, mark } = RESULTS[result];
                return (
                  <li key={told} className="claim-result px-5 py-4 sm:px-6" style={turn(index, 0.25)}>
                    <p className={`flex items-center gap-2 text-[15px] font-semibold ${tone}`}>
                      <span aria-hidden className={`flex size-6 shrink-0 items-center justify-center rounded-full ${mark}`}><Icon size={13} strokeWidth={2.5} /></span>
                      {text}
                    </p>
                    <dl className="mt-2 grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-4 text-[16px] leading-snug sm:text-[17px]">
                      <div><dt className="text-[13px] leading-5 text-crux-text-secondary">You were told</dt><dd>{told}</dd></div>
                      <div><dt className="text-[13px] leading-5 text-crux-text-secondary">{label}</dt><dd className="font-semibold">{answer}</dd></div>
                    </dl>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="mt-3.5 text-[13px] leading-5 text-crux-text-secondary">A made-up message about a made-up project. A filing can be old or wrong too, so a difference is a reason to ask.</p>
        </div>
      </div>
    </section>
  );
}
