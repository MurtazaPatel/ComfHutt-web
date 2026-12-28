"use client";

import { useWords } from "@/lib/ask/words";
import { sourceText, type Answer, type AnswerPoint } from "@/lib/ask/answers";

/** The source and its date sit beside the sentence they support, not on a line of their own. */
const CITE =
  "cite inline-block max-w-full rounded-md bg-crux-bg-secondary px-1.5 text-[12px] leading-5 text-crux-text-secondary";

function Sources({ sources }: Pick<AnswerPoint, "sources">) {
  const t = useWords();
  return sources.map((source, index) => (
    <span key={`${sourceText(source)}-${index}`}>
      {" "}
      <span className="sr-only">{t.common.source}: </span>
      {source.url ? (
        <a href={source.url} target="_blank" rel="noreferrer" className={`${CITE} underline decoration-crux-text-muted/60 underline-offset-2 hover:bg-crux-green-tint hover:text-crux-green-deep`}>
          {sourceText(source)}<span className="sr-only"> {t.common.opensNewTab}</span>
        </a>
      ) : <span className={CITE}>{sourceText(source)}</span>}
    </span>
  ));
}

/** One suggested answer as plain text on the page. Everything is rendered as text, never as HTML. */
export function AnswerView({ answer }: { answer: Answer }) {
  return (
    <div className="ask-in max-w-[68ch] text-[16px] leading-7 text-crux-text-primary">
      <p data-tour={answer.lead.sources.length > 0 ? "source" : undefined}>{answer.lead.text}<Sources sources={answer.lead.sources} /></p>
      {answer.points.length > 0 && (
        <ul className="mt-4 list-disc space-y-3 pl-5 marker:text-crux-green-mid">
          {answer.points.map((point, index) => (
            <li key={`${point.label ?? ""}-${index}`} data-tour={answer.lead.sources.length === 0 && index === answer.points.findIndex(({ sources }) => sources.length > 0) ? "source" : undefined} className="pl-1">
              {point.label && <strong className="font-semibold">{point.label}: </strong>}
              {point.text}
              <Sources sources={point.sources} />
            </li>
          ))}
        </ul>
      )}
      {answer.close && <p className="mt-4">{answer.close}</p>}
    </div>
  );
}
