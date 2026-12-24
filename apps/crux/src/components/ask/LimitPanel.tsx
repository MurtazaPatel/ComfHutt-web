"use client";

import Link from "next/link";
import { formatNumber } from "@/components/fg1/format";
import type { PackOffer } from "@/config/ask";
import type { QuestionId } from "@/lib/ask/answers";
import { useWords } from "@/lib/ask/words";

/**
 * Today's free questions are used. What still works comes first, then when free questions return, then the pack,
 * and the pack only when a price has been set.
 */
export function LimitPanel({ questions, projectName, onQuestion, pack }: {
  questions: QuestionId[];
  projectName: string | null;
  onQuestion: (question: QuestionId) => void;
  pack: PackOffer | null;
}) {
  const t = useWords();
  const amount = pack && { questions: formatNumber(pack.questions), price: `₹${formatNumber(pack.priceInr)}` };
  return (
    <section aria-label={t.limit.label} className="ask-in max-w-[68ch] rounded-[var(--radius-card)] border border-crux-border bg-white p-5 text-[15px] leading-6 text-crux-text-primary sm:p-6">
      <h2 className="text-[18px] font-semibold">{t.limit.title}</h2>
      <p className="mt-2 text-crux-text-secondary">{t.limit.stillFree}</p>
      {questions.length > 0 && (
        <div className="mt-4">
          <p className="font-medium">{projectName ? t.limit.readyFor({ project: projectName }) : t.limit.ready}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {questions.map((question) => <button key={question} type="button" onClick={() => onQuestion(question)} className="min-h-11 rounded-full border border-crux-border bg-white px-4 text-left text-[14px] hover:border-crux-green-mid hover:bg-crux-green-tint focus-visible:rounded-full">{t.questions[question]}</button>)}
          </div>
        </div>
      )}
      <p className="mt-4 border-t border-crux-line pt-4">{t.limit.returns}</p>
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
