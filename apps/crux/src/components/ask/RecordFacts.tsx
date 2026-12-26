import type { AgentStatement } from "@/lib/ask/agent";
import type { AnswerSource } from "@/lib/ask/answers";
import { Sourced } from "./AnswerLines";

/**
 * What the records already say, while the AI thinks. Set apart and smaller, so nobody takes it for the answer. It stays
 * where it is when the answer comes, and only its title changes.
 */
export function RecordFacts({ facts, all, title }: { facts: AgentStatement[]; all: AnswerSource[]; title: string }) {
  return (
    <section aria-label={title} data-testid="record-facts" className="ask-in border-l-2 border-crux-border pl-4 text-[14px] leading-6 text-crux-text-secondary">
      <p className="mb-1.5 text-[13px] font-medium leading-5 text-crux-text-primary">{title}</p>
      <ul className="space-y-1.5">
        {facts.map((fact) => <li key={fact.text}><Sourced sources={fact.sources} all={all} delay={null} inline>{fact.text}</Sourced></li>)}
      </ul>
    </section>
  );
}
