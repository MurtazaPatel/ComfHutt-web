"use client";

import Link from "next/link";
import { formatDate, formatNumber } from "@/components/fg1/format";
import type { PackOffer } from "@/config/ask";
import { resetClock, type Allowance, type Limited } from "@/lib/ask/allowance";
import type { QuestionId } from "@/lib/ask/answers";
import { useWords } from "@/lib/ask/words";
import { UsageLink } from "./UsageLink";

/**
 * The AI could not take part in this answer. Why, in the service's own words, then what still works, and when free
 * questions return. Only `visitor` is about this person: the other two are never put down to them. The pack comes last,
 * and only when a price has been set.
 */
export function LimitPanel({ limited, why, today, questions, projectName, onQuestion, pack }: {
  limited: Limited;
  why: string | null;
  today: Allowance | null;
  questions: QuestionId[];
  projectName: string | null;
  onQuestion: (question: QuestionId) => void;
  pack: PackOffer | null;
}) {
  const t = useWords();
  const amount = pack && { questions: formatNumber(pack.questions), price: `₹${formatNumber(pack.priceInr)}` };
  return (
    <section aria-label={t.limit.label} className="ask-in max-w-[68ch] rounded-[var(--radius-card)] border border-crux-border bg-white p-5 text-[15px] leading-6 text-crux-text-primary sm:p-6">
      <p className="font-medium">{why ?? (limited === "visitor" ? t.limit.title : t.limit.titleOthers)}</p>
      <p className="mt-2 text-crux-text-secondary">{t.limit.stillFree}</p>
      {questions.length > 0 && (
        <div className="mt-4">
          <p className="font-medium">{projectName ? t.limit.readyFor({ project: projectName }) : t.limit.ready}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {questions.map((question) => <button key={question} type="button" onClick={() => onQuestion(question)} className="min-h-11 rounded-full border border-crux-border bg-white px-4 text-left text-[14px] hover:border-crux-green-mid hover:bg-crux-green-tint focus-visible:rounded-full">{t.questions[question]}</button>)}
          </div>
        </div>
      )}
      {today && (
        <p className="mt-4 border-t border-crux-line pt-4 text-crux-text-secondary">
          {limited === "visitor" && `${t.limit.perDay({ count: today.perDay })} `}{t.limit.returns({ clock: resetClock(today.resetsAt), date: formatDate(today.resetsAt, t) })}
        </p>
      )}
      <UsageLink className="mt-1 inline-flex min-h-11 items-center" />
      {pack && amount && (
        <div className="mt-4 border-t border-crux-line pt-4">
          {pack.sample && <p className="mb-2 font-semibold">{t.limit.sample}</p>}
          <p>{t.limit.pack(amount)}</p>
          {pack.sample
            ? <p className="btn-crux btn-crux--outline mt-3 w-fit cursor-default">{t.limit.buy(amount)}</p>
            : <Link href={pack.href} className="btn-crux btn-crux--outline mt-3">{t.limit.buy(amount)}</Link>}
        </div>
      )}
    </section>
  );
}
