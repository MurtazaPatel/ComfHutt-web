import Link from "next/link";
import { formatNumber } from "@/components/fg1/format";
import type { PackOffer } from "@/config/ask";
import { QUESTIONS, type QuestionId } from "@/lib/ask/answers";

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
  return (
    <section aria-label="Free questions for today" className="ask-in max-w-[68ch] rounded-[var(--radius-card)] border border-crux-border bg-white p-5 text-[15px] leading-6 text-crux-text-primary sm:p-6">
      <h2 className="text-[18px] font-semibold">You have used today’s free questions</h2>
      <p className="mt-2 text-crux-text-secondary">Every grade, all seven checks and the places to start are still free, with no limit and no sign-in.</p>
      {questions.length > 0 && (
        <div className="mt-4">
          <p className="font-medium">Ready answers{projectName ? ` for ${projectName}` : ""}, also free</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {questions.map((question) => <button key={question} type="button" onClick={() => onQuestion(question)} className="min-h-11 rounded-full border border-crux-border bg-white px-4 text-left text-[14px] hover:border-crux-green-mid hover:bg-crux-green-tint focus-visible:rounded-full">{QUESTIONS[question]}</button>)}
          </div>
        </div>
      )}
      <p className="mt-4 border-t border-crux-line pt-4">Your free questions return at midnight, India time.</p>
      {pack && (
        <div className="mt-4 border-t border-crux-line pt-4">
          {pack.sample && <p className="mb-2 font-semibold">Sample price, invented for this preview.</p>}
          <p>If you need more before then: {formatNumber(pack.questions)} questions for ₹{formatNumber(pack.priceInr)}. One payment. It never renews by itself.</p>
          {pack.sample
            ? <p className="btn-crux btn-crux--outline mt-3 w-fit cursor-default">Buy {formatNumber(pack.questions)} questions</p>
            : <Link href={pack.href} className="btn-crux btn-crux--outline mt-3">Buy {formatNumber(pack.questions)} questions</Link>}
        </div>
      )}
    </section>
  );
}
