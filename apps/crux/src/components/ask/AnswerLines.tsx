"use client";

import { useId, useState, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import type { AgentStatement } from "@/lib/ask/agent";
import { labelOf, layOut, type AnswerTable, type Block, type WebSource } from "@/lib/ask/answer-format";
import { sourceText, type AnswerSource } from "@/lib/ask/answers";
import { useWords } from "@/lib/ask/words";
import { answerWordsFor, type AnswerWords } from "@/lib/ask/words/answer-words";
import { cn } from "@/lib/utils";

/** Words appear at a quick reading pace. */
const WORD_MS = 16;
/** Text that is already here is on the page at once. Its words finish appearing within this, however many came together. */
const LONGEST_MS = 700;
const BACKLOG_MS = 450;
const wordsIn = (text: string) => text.split(/(?<=\s)/);
const wordsMs = (text: string) => Math.min(wordsIn(text).length * WORD_MS, LONGEST_MS);

/** When the words of a line begin to appear, in milliseconds from now. */
export type Pace = (text: string) => number;
/** Every line is on the page the moment it arrives. Only how its words fade in is spaced out. */
export function newPace(): Pace {
  let free = 0;
  return (text) => {
    const now = performance.now();
    const start = Math.min(Math.max(free, now), now + BACKLOG_MS);
    free = start + wordsMs(text);
    return start - now;
  };
}

function Words({ text, moving, from }: { text: string; moving: boolean; from: number }) {
  if (!moving) return text;
  const parts = wordsIn(text);
  const step = Math.min(WORD_MS, LONGEST_MS / parts.length);
  return parts.map((part, index) => <span key={index} className="ask-word" style={{ animationDelay: `${Math.round(from + index * step)}ms` }}>{part}</span>);
}

export function uniqueSources(statements: AgentStatement[]): AnswerSource[] {
  const seen = new Map<string, AnswerSource>();
  for (const { sources } of statements) for (const source of sources) if (!seen.has(sourceText(source))) seen.set(sourceText(source), source);
  return [...seen.values()];
}

const MARK = "relative ml-1.5 inline-flex min-h-5 touch-manipulation select-none items-center justify-center rounded-md px-1.5 align-[2px] text-[11px] font-semibold leading-4 before:absolute before:-inset-3 before:content-['']";
const QUIET_MARK = "bg-crux-green-tint text-crux-green-deep hover:bg-crux-green-dark hover:text-white";

/** Words, or a table, with small numbered marks that open their sources in place. */
export function Sourced({ sources, all, delay, inline, children }: { sources: AnswerSource[]; all: AnswerSource[]; delay: number | null; inline: boolean; children: ReactNode }) {
  const t = useWords();
  const [open, setOpen] = useState(false);
  const id = useId();
  const mark = sources.length > 0 && (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={id}
      aria-label={`${sources.length === 1 ? t.common.source : t.common.sources}: ${sources.map(sourceText).join("; ")}`}
      onClick={() => setOpen((now) => !now)}
      style={delay === null ? undefined : { animationDelay: `${delay}ms` }}
      className={cn(MARK, "min-w-5 tabular-nums", delay !== null && "ask-word", open ? "bg-crux-green-dark text-white" : QUIET_MARK)}
    >
      {sources.map((source) => all.findIndex((item) => sourceText(item) === sourceText(source)) + 1).join(", ")}
    </button>
  );
  return (
    <div>
      {inline ? <p className="break-words">{children}{mark}</p> : <>{children}{mark && <p className="mt-2 text-[13px] leading-6 text-crux-text-secondary">{sources.length === 1 ? t.common.source : t.common.sources}{mark}</p>}</>}
      {open && (
        <ul id={id} className="ask-in mt-2 space-y-1 border-l-2 border-crux-green pl-4 text-[14px] leading-6 text-crux-text-secondary">
          {sources.map((source) => (
            <li key={sourceText(source)}>
              {source.url
                ? <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-crux-green-dark underline underline-offset-4">{sourceText(source)}<ExternalLink aria-hidden size={14} className="shrink-0" /><span className="sr-only"> {t.common.opensNewTab}</span></a>
                : sourceText(source)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The page a line was found on, beside the line. The site shown is the one the address leads to. */
function WebLink({ source }: { source: WebSource }) {
  const t = useWords();
  return (
    <a href={source.url} target="_blank" rel="noopener nofollow noreferrer" referrerPolicy="no-referrer" title={source.title} className={cn(MARK, "max-w-full gap-1 border border-crux-border bg-white font-medium text-crux-text-secondary hover:border-crux-green-mid hover:text-crux-green-dark")}>
      <span className="min-w-0 break-all">{source.site}</span>
      <ExternalLink aria-hidden size={11} className="shrink-0" />
      <span className="sr-only">: {source.title}. {source.seenAt && t.answer.webSeen({ date: source.seenAt })} {t.common.opensNewTab}</span>
    </a>
  );
}

/** Parts about the reader, or that give them something to do or to ask. One note under the answer speaks for all their lines. */
export const ACTS: ReadonlySet<string> = new Set(["for_you", "ask_builder", "papers", "next"]);

function Statement({ statement, before, all, pace, apart, said }: { statement: AgentStatement; before: AgentStatement | undefined; all: AnswerSource[]; pace: Pace | null; apart: boolean; said: AnswerWords }) {
  const { text, kind, section, sources, web } = statement;
  // Set once, when the line arrives: it starts as the line before it finishes, never long after.
  const [from] = useState(() => pace?.(text) ?? 0);
  const delay = pace ? from + wordsMs(text) : null;
  // General words set apart already have their own line above them that says so.
  const label = apart ? null : labelOf(statement, before);
  // A line that rests on no record says so itself, so it is never taken for one.
  const nature = apart || (section && ACTS.has(section)) ? null : kind === "general" ? said.generalMark : kind === "view" && section !== "expert" ? said.viewMark : null;
  return (
    <Sourced sources={sources} all={all} delay={delay} inline>
      {label && <strong className={cn("font-semibold", pace && "ask-word")} style={pace ? { animationDelay: `${from}ms` } : undefined}>{label}: </strong>}
      <Words text={text} moving={pace !== null} from={from} />
      {nature && <span className="ml-1.5 whitespace-nowrap text-[13px] text-crux-text-secondary">({nature})</span>}
      {web.map((source) => <WebLink key={source.url} source={source} />)}
      {(kind === "record" || kind === "web") && sources.length + web.length === 0 && <span className="ml-1.5 text-[13px] text-crux-text-secondary">{said.sourceMissing}</span>}
    </Sourced>
  );
}

/** Wider than a phone, it moves sideways inside itself. The page never does. */
function Table({ table, said }: { table: AnswerTable; said: AnswerWords }) {
  const [corner, ...columns] = table.columns;
  const cell = "border-b border-crux-line py-2.5 pr-4 text-left align-top";
  return (
    <div role="region" tabIndex={0} aria-label={said.sections.compare} className="overflow-x-auto overscroll-x-contain">
      <table className="w-full border-collapse text-[15px] leading-6">
        <thead><tr>
          <th scope="col" className={cn(cell, "sticky left-0 z-10 min-w-24 bg-white font-medium text-crux-text-secondary")}>{corner}</th>
          {columns.map((column, index) => <th key={index} scope="col" className={cn(cell, "min-w-27 font-semibold")}>{column}</th>)}
        </tr></thead>
        <tbody>{table.rows.map(([name, ...cells], row) => (
          <tr key={row}>
            <th scope="row" className={cn(cell, "sticky left-0 z-10 min-w-24 break-words bg-white font-medium text-crux-text-secondary")}>{name}</th>
            {cells.map((value, index) => <td key={index} className={cn(cell, "min-w-27 break-words")}>{value || <span className="text-crux-text-secondary">{said.emptyCell}</span>}</td>)}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Lines({ block, all, pace, name, said }: { block: Block<AgentStatement>; all: AnswerSource[]; pace: Pace | null; name: string | null; said: AnswerWords }) {
  // The name has just been given, so the line need not begin with it again.
  const own = (line: AgentStatement, index: number) => (index === 0 && name && line.text.toLowerCase().startsWith(`${name}: `.toLowerCase()) ? { ...line, text: line.text.slice(name.length + 2) } : line);
  const [first] = block.lines;
  if (first?.table) return <Sourced sources={first.sources} all={all} delay={null} inline={false}><Table table={first.table} said={said} /></Sourced>;
  const items = block.lines.map((line, index) => ({ key: block.from + index, line: <Statement statement={own(line, index)} before={block.lines[index - 1]} all={all} pace={pace} apart={block.apart} said={said} /> }));
  if (block.format === "bullet") return <ul className="list-disc space-y-2 pl-5 marker:text-crux-text-muted">{items.map(({ key, line }) => <li key={key} className="pl-1">{line}</li>)}</ul>;
  if (block.format === "step") return <ol start={block.start} className="list-decimal space-y-2 pl-6 marker:font-medium marker:tabular-nums marker:text-crux-text-secondary">{items.map(({ key, line }) => <li key={key} className="pl-1">{line}</li>)}</ol>;
  return <div className="space-y-3">{items.map(({ key, line }) => <div key={key}>{line}</div>)}</div>;
}

/** The lines of an answer under their headings. More lines only ever add to the end. */
export function AnswerLines({ statements, all, focus, nameOf, pace }: { statements: AgentStatement[]; all: AnswerSource[]; focus: string | null; nameOf: (id: string) => string | null; pace: Pace | null }) {
  const said = answerWordsFor(statements, useWords());
  const blocks = layOut(statements, focus);
  return blocks.map((block, index) => {
    const name = block.project && nameOf(block.project);
    const Name = block.heading ? "h4" : "h3";
    return (
      <div key={block.from} className={cn(index > 0 && (block.heading ? "pt-3.5" : name ? "pt-2" : ""), block.apart && "border-l-2 border-dashed border-crux-text-muted pl-4")}>
        {block.heading && <h3 className="mb-2 text-[17px] font-semibold leading-6">{said.sections[block.heading]}</h3>}
        {block.heading === "expert" && <p className="-mt-1 mb-2 text-[13px] leading-5 text-crux-text-secondary">{said.viewNote}</p>}
        {name && <Name className="mb-1 text-[16px] font-semibold">{name}</Name>}
        {block.apart && !blocks[index - 1]?.apart && <p className="text-[13px] font-medium leading-6 text-crux-text-secondary">{said.general}</p>}
        <Lines block={block} all={all} pace={pace} name={name} said={said} />
      </div>
    );
  });
}
