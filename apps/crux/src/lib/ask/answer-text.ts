import type { AgentClaim, AgentStatement } from "./agent";
import { labelOf, layOut } from "./answer-format";
import { sourceText, type AnswerSource } from "./answers";
import { answerWordsFor } from "./words/answer-words";
import type { Words } from "./words/en";

/** An answer as plain text, for copying: the same parts, in the same order, saying the same about where each line comes from. */
export function answerText({ statements, facts = [], factsAt = 0, claims, ask }: { statements: AgentStatement[]; facts?: AgentStatement[]; factsAt?: number; claims: AgentClaim[]; ask: { project: { id: string } | null } }, sources: AnswerSource[], nameOf: (id: string) => string | null, t: Words): string {
  const said = answerWordsFor([...facts, ...statements], t);
  const wordsOf = (statement: AgentStatement, before: AgentStatement | undefined): string => {
    const { kind, text, web } = statement;
    const label = labelOf(statement, before);
    const line = `${label ? `${label}: ` : ""}${text}`;
    if (kind === "general") return t.copied.general({ text: line });
    if (kind === "view") return t.copied.view({ text: line });
    return web.length > 0 ? `${line} (${web.map(({ url }) => url).join(", ")})` : line;
  };
  const partsOf = (lines: AgentStatement[]) => layOut(lines, ask.project?.id ?? null).map((block) => {
    const name = block.project && nameOf(block.project);
    const lines = block.lines.map((line, index) => {
      if (line.table) return [line.table.columns, ...line.table.rows.map((row) => row.map((cell) => cell || said.emptyCell))].map((row) => row.join(" | ")).join("\n");
      return `${block.format === "bullet" ? "- " : block.format === "step" ? `${block.start + index}. ` : ""}${wordsOf(line, block.lines[index - 1])}`;
    });
    return [block.heading && said.sections[block.heading], name && `${name}:`, lines.join(block.format === "text" ? "\n\n" : "\n")].filter(Boolean).join("\n");
  });
  const box = facts.length ? [[said.facts, ...facts.map(({ text }) => `- ${text}`)].join("\n")] : [];
  const parts = [...partsOf(statements.slice(0, factsAt)), ...box, ...partsOf(statements.slice(factsAt))];
  const told = claims.map(({ said, filed, source, asOf }) => `${t.copied.told({ said })}\n${t.copied.filed({ filed, source: source && [source, asOf].filter(Boolean).join(", ") })}`);
  return [...told, ...parts, ...(sources.length ? [t.copied.sources({ sources: sources.map(sourceText).join("; ") })] : []), t.common.preview].join("\n\n");
}
