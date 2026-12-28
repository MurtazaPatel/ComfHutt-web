"use client";

import { useId, useState, type ReactNode } from "react";
import { ArrowRight, Columns3, RotateCw } from "lucide-react";
import { KeptWhere } from "@/components/ask/KeptWhere";
import { formatDate, formatNumber } from "@/components/fg1/format";
import type { ChecklistItem } from "@/lib/ask/checklist";
import { MAX_COMPARE } from "@/lib/ask/compare";
import type { KeptData, KeptPlace, KeptStore } from "@/lib/ask/kept";
import { builtPct, nextStep } from "@/lib/ask/last-visit";
import { refFrom, type ProjectRef } from "@/lib/ask/project-ref";
import { leadAndRest } from "@/lib/ask/starts";
import { useWords } from "@/lib/ask/words";
import { payloadResultShort } from "@/lib/fg1/result";
import type { ComeBack, HomeRow } from "./useComeBack";
import { WhatChanged } from "./WhatChanged";

/** How many questions of one project the home lists. The checklist has them all. */
const QUESTIONS = 3;
const LINK = "inline-flex min-h-11 touch-manipulation items-center gap-2 text-left text-[14px] font-medium leading-5 text-crux-green-dark underline-offset-4 hover:underline";

export interface HomePartsProps {
  data: ComeBack;
  kept: KeptData;
  place: KeptPlace;
  /** Null for someone signed out, who has a last visit but keeps nothing. */
  store: KeptStore | null;
  onOpen: (project: ProjectRef) => void;
  onAsk: ((question: string, project: { id: string; name: string }, pointId: string) => void) | null;
  onChecklist: (project: ProjectRef) => void;
  onCompare: (ids: string[]) => void;
  onSaved: () => void;
  onForget: () => void;
  onFailed: () => void;
}

function Part({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="border-t border-crux-line pt-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id={id} className="text-[16px] font-semibold leading-6 text-crux-text-primary">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Continue({ last, canKeep, onOpen, onAsk, onChecklist, onForget }: { last: NonNullable<ComeBack["last"]>; canKeep: boolean } & Pick<HomePartsProps, "onOpen" | "onAsk" | "onChecklist" | "onForget">) {
  const t = useWords();
  const { payload, before, changes, items } = last;
  const project = refFrom(payload);
  const step = nextStep(payload, before, items);
  return (
    <Part title={t.mine.continueWith({ project: project.name })}>
      <WhatChanged before={before} payload={payload} changes={changes} className="mt-1" />
      {step?.kind === "start" && onAsk && (
        <div className="mt-3">
          <p className="max-w-[62ch] text-[15px] leading-6 text-crux-text-primary"><span className="text-crux-text-secondary">{t.mine.nextStep}: </span>{leadAndRest(step.point.saw)[0]}</p>
          <button type="button" onClick={() => onAsk(step.point.ask_crux, { id: project.id, name: project.name }, step.point.id)} className={LINK}>{step.point.ask_crux}<ArrowRight aria-hidden size={15} className="shrink-0" /></button>
        </div>
      )}
      {step?.kind === "question" && (
        <div className="mt-3">
          <p className="max-w-[62ch] text-[15px] leading-6 text-crux-text-primary"><span className="text-crux-text-secondary">{t.mine.nextStep}: </span>{t.mine.askBuilder({ question: step.item.text })}</p>
          {canKeep && <button type="button" onClick={() => onChecklist(project)} className={LINK}>{t.mine.openList({ project: project.name })}<ArrowRight aria-hidden size={15} className="shrink-0" /></button>}
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={() => onOpen(project)} className="btn-crux btn-crux--outline">{t.kept.openGrade}</button>
        <button type="button" onClick={onForget} className="min-h-11 rounded-full px-3 text-[14px] text-crux-text-secondary hover:text-crux-text-primary focus-visible:rounded-full">{t.mine.forget}</button>
      </div>
    </Part>
  );
}

const openAsks = (items: ChecklistItem[]) => items.filter((item) => item.group === "ask" && !item.done);

function Row({ row: { project, payload, items }, onOpen, onRetry }: { row: HomeRow; onOpen: HomePartsProps["onOpen"]; onRetry: (id: string) => void }) {
  const t = useWords();
  const built = payload && builtPct(payload);
  const price = payload?.facts?.price;
  const figures = payload && [
    { label: t.kept.rows.completion, value: payload.project.rera_completion_date ? formatDate(payload.project.rera_completion_date, t) : null },
    { label: t.mine.workDone, value: built === null ? null : t.mine.percent({ value: built }) },
    { label: price?.basis !== "unbooked" ? t.card.price : price.covers === "homes" ? t.mine.unsoldHomesPrice : t.mine.unsoldPrice, value: price ? t.card.pricePerSqft({ price: `₹${formatNumber(price.per_sqft)}` }) : null },
    { label: t.mine.toAsk, value: t.mine.openQuestions({ count: openAsks(items).length }) },
  ];
  return (
    <li className="py-4">
      <button type="button" onClick={() => onOpen(project)} className="-mx-3 flex min-h-11 w-[calc(100%+1.5rem)] touch-manipulation items-center justify-between gap-4 rounded-[var(--radius-control)] px-3 text-left transition-colors duration-150 hover:bg-crux-green-tint motion-reduce:transition-none">
        <span className="min-w-0 break-words text-[16px] font-medium leading-6 text-crux-text-primary">{project.name}</span>
        {payload && <span className="shrink-0 text-[15px] font-semibold text-crux-text-primary">{payloadResultShort(payload, t)}</span>}
      </button>
      {figures ? (
        <dl className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
          {figures.map(({ label, value }) => (
            <div key={label} className="flex min-w-0 flex-col">
              <dt className="text-[12px] leading-5 text-crux-text-secondary">{label}</dt>
              <dd className={value === null ? "text-[14px] leading-5 text-crux-text-secondary" : "text-[14px] leading-5 text-crux-text-primary"}>{value ?? t.mine.notInRecord}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="text-[14px] leading-6 text-crux-text-secondary">
          <p>{t.kept.loadFailed({ project: project.name })}</p>
          <button type="button" onClick={() => onRetry(project.id)} className={LINK}><RotateCw aria-hidden size={15} />{t.common.tryAgain}</button>
        </div>
      )}
    </li>
  );
}

function Questions({ row, first, onTick, onChecklist }: { row: HomeRow; first: string[]; onTick: (key: string, done: boolean) => void; onChecklist: HomePartsProps["onChecklist"] }) {
  const t = useWords();
  const id = useId();
  const shown = row.items.filter((item) => first.includes(item.key));
  const more = openAsks(row.items).filter((item) => !first.includes(item.key)).length;
  return (
    <div className="mt-4">
      <h3 id={id} className="text-[14px] font-medium leading-6 text-crux-text-secondary">{row.project.name}</h3>
      <ul aria-labelledby={id}>
        {shown.map((item) => (
          <li key={item.key}>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
              <input type="checkbox" checked={item.done} onChange={(event) => onTick(item.key, event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-crux-green-dark" />
              <span className={item.done ? "min-w-0 break-words text-[15px] leading-6 text-crux-text-secondary line-through" : "min-w-0 break-words text-[15px] leading-6 text-crux-text-primary"}><strong className="font-semibold">{item.label}: </strong>{item.text}</span>
            </label>
          </li>
        ))}
      </ul>
      {more > 0 && <button type="button" onClick={() => onChecklist(row.project)} className={LINK}>{t.mine.moreQuestions({ count: more, project: row.project.name })}<ArrowRight aria-hidden size={15} className="shrink-0" /></button>}
    </div>
  );
}

/**
 * Where someone is with their search, and what to do next. It stands under the question box in place of the suggestions,
 * so nothing above it moves when it arrives. useComeBack decides whether there is anything to show.
 */
export function HomeParts({ data, kept, place, store, onOpen, onAsk, onChecklist, onCompare, onSaved, onForget, onFailed }: HomePartsProps) {
  const t = useWords();
  const { last, changed, rows } = data;
  // The questions listed when it opened. One that gets ticked stays in its place, ticked, and can be unticked.
  const [listed, setListed] = useState<Record<string, string[]>>({});
  const missing = rows.filter(({ project }) => !(project.id in listed));
  if (missing.length > 0) setListed({ ...listed, ...Object.fromEntries(missing.map(({ project, items }) => [project.id, openAsks(items).slice(0, QUESTIONS).map((item) => item.key)])) });

  const tick = (row: HomeRow, key: string, done: boolean) => {
    if (!store) return;
    void store.putChecklist(row.project, row.items.map((item) => (item.key === key ? { ...item, done } : item))).then((ok) => { if (!ok) onFailed(); });
  };
  const asking = rows.filter(({ project }) => (listed[project.id]?.length ?? 0) > 0);

  return (
    <div className="ask-in space-y-8 text-left">
      {last && <Continue last={last} canKeep={store !== null} onOpen={onOpen} onAsk={onAsk} onChecklist={onChecklist} onForget={onForget} />}
      {rows.length > 0 && (
        <Part
          title={t.mine.shortlist}
          aside={rows.length > 1 && <button type="button" onClick={() => onCompare(rows.slice(0, MAX_COMPARE).map(({ project }) => project.id))} className="btn-crux btn-crux--outline"><Columns3 aria-hidden size={17} />{t.menu.compare}</button>}
        >
          <ul className="mt-1 divide-y divide-crux-line">{rows.map((row) => <Row key={row.project.id} row={row} onOpen={onOpen} onRetry={data.retry} />)}</ul>
          <KeptWhere place={place} className="text-[13px] leading-5" />
          {kept.projects.length > rows.length && <button type="button" onClick={onSaved} className={LINK}>{t.mine.seeAll({ count: kept.projects.length })}<ArrowRight aria-hidden size={15} className="shrink-0" /></button>}
        </Part>
      )}
      {asking.length > 0 && (
        <Part title={t.mine.toAsk}>
          {asking.map((row) => <Questions key={row.project.id} row={row} first={listed[row.project.id] ?? []} onTick={(key, done) => tick(row, key, done)} onChecklist={onChecklist} />)}
        </Part>
      )}
      {changed.length > 0 && (
        <Part title={t.mine.changed}>
          <ul className="divide-y divide-crux-line">
            {changed.map(({ before, payload, changes }) => (
              <li key={before.id} className="py-3">
                <button type="button" onClick={() => onOpen(refFrom(payload))} className={LINK}>{payload.project.name}<ArrowRight aria-hidden size={15} className="shrink-0" /></button>
                <WhatChanged before={before} payload={payload} changes={changes} />
              </li>
            ))}
          </ul>
        </Part>
      )}
    </div>
  );
}
