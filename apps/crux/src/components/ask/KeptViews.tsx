"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, Columns3, ListChecks, RotateCw, Trash2 } from "lucide-react";
import { CHECK_ORDER, formatDate } from "@/components/fg1/format";
import { buildChecklist, mergeChecklist, progress, type ChecklistItem } from "@/lib/ask/checklist";
import { buildComparison, MAX_COMPARE, type CompareCell, type CompareRow } from "@/lib/ask/compare";
import { MAX_NOTE, type KeptData, type KeptPlace, type KeptStore } from "@/lib/ask/kept";
import type { ProjectRef } from "@/lib/ask/project-ref";
import { ITEM_NAMES } from "@/lib/ask/item-names";
import { loadWords } from "@/lib/ask/language";
import { storedPayload } from "@/lib/ask/shown";
import { withReturn } from "@/lib/auth/return-path";
import { useWords } from "@/lib/ask/words";
import type { Words } from "@/lib/ask/words/en";
import { trackEvent } from "@/lib/fg1/analytics";
import { cn } from "@/lib/utils";
import { AskAbout } from "./AskAbout";
import { useGrades } from "./useGrades";
import type { Viewer } from "./useKept";
import { useOutcomes } from "./useOutcomes";
import { KeptWhere } from "./KeptWhere";
import { isAccountView, type OwnView } from "./views";

const CHOICE =
  "inline-flex min-h-11 max-w-full touch-manipulation items-center gap-2 rounded-[22px] border px-4 text-left text-[14px] leading-5 transition-colors duration-150 motion-reduce:transition-none";
const CHOSEN = "border-crux-green-mid bg-crux-green-tint text-crux-green-deep";
const NOT_CHOSEN = "border-crux-border bg-white text-crux-text-primary hover:border-crux-green-mid hover:bg-crux-green-tint";
const views = ({ kept, mine, chats, usage }: Words): Record<OwnView, { title: string; out: string }> => ({
  saved: { title: kept.savedTitle, out: kept.savedSignIn },
  compare: { title: kept.compareTitle, out: kept.compareSignIn },
  checklist: { title: kept.checklistTitle, out: kept.checklistSignIn },
  reports: { title: mine.reports, out: mine.reportsSignIn },
  settings: { title: mine.settings, out: mine.settingsSignIn },
  chats: { title: chats.title, out: chats.signIn },
  usage: { title: usage.title, out: "" }, // open to everybody
});

export function Frame({ view, wide = false, children }: { view: OwnView; wide?: boolean; children: ReactNode }) {
  const t = useWords();
  return (
    <div className="h-full overflow-y-auto overscroll-contain">
      <div className={cn("ask-in mx-auto w-full px-4 pb-16 pt-6 sm:px-6", wide ? "max-w-[960px]" : "max-w-[768px]")}>
        <h1 tabIndex={-1} data-view-title className="text-[28px] font-bold leading-tight tracking-[-0.03em] text-crux-text-primary outline-none">{views(t)[view].title}</h1>
        {children}
      </div>
    </div>
  );
}

const Lead = ({ children }: { children: ReactNode }) => <p className="mt-2 max-w-[62ch] text-[14px] leading-6 text-crux-text-secondary">{children}</p>;

function Empty({ children, onCheck }: { children: ReactNode; onCheck: () => void }) {
  const t = useWords();
  return (
    <div className="mt-8">
      <p className="max-w-[52ch] text-[16px] leading-7 text-crux-text-primary">{children}</p>
      <button type="button" onClick={onCheck} className="btn-crux mt-5">{t.kept.checkProject}</button>
    </div>
  );
}

export function Retry({ onClick }: { onClick: () => void }) {
  const t = useWords();
  return <button type="button" onClick={onClick} className="btn-crux btn-crux--outline mt-3"><RotateCw aria-hidden size={16} />{t.common.tryAgain}</button>;
}

/** Never "nothing saved" while the account has not been read: there may be things from another phone. */
function NothingYet({ place, children, onCheck }: { place: KeptPlace; children: ReactNode; onCheck: () => void }) {
  return place.where === "account" ? <Empty onCheck={onCheck}>{children}</Empty> : null;
}

/** Kept, and hidden by CRUX since. Its name and grade are gone, and it can only be taken off the list. */
function Gone({ items, label, onRemove }: { items: ProjectRef[]; label: string; onRemove: (project: ProjectRef) => void }) {
  const t = useWords();
  return items.length > 0 && (
    <ul className="mt-6 divide-y divide-crux-line border-y border-crux-line">
      {items.map((project) => (
        <li key={project.id} className="flex flex-wrap items-center justify-between gap-x-4 py-2">
          <span className="min-w-0 text-[14px] leading-6 text-crux-text-secondary">{t.kept.goneNow}</span>
          <button type="button" onClick={() => onRemove(project)} className="min-h-11 rounded-full px-3 text-[13px] font-medium text-crux-green-dark hover:bg-crux-green-tint focus-visible:rounded-full">{label}</button>
        </li>
      ))}
    </ul>
  );
}

/** For someone signed out who opens one of these addresses directly. */
export function SignedOutView({ view, viewer, onSignIn, path = `/ask/${view}` }: { view: OwnView; path?: string; viewer: Viewer; onSignIn: () => void }) {
  const t = useWords();
  return (
    <Frame view={view}>
      {viewer === "checking" ? <p className="mt-6 text-[15px] text-crux-text-secondary">{t.kept.checking}</p> : (
        <>
          <p className="mt-4 max-w-[52ch] text-[16px] leading-7 text-crux-text-primary">{views(t)[view].out}</p>
          {!isAccountView(view) && view !== "chats" && <Lead>{t.kept.signedOut}</Lead>}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link prefetch={false} href={withReturn("/signin", path)} onClick={onSignIn} className="btn-crux">{t.common.signIn}</Link>
            <Link prefetch={false} href={withReturn("/signup", path)} onClick={onSignIn} className="btn-crux btn-crux--outline">{t.common.createAccount}</Link>
          </div>
        </>
      )}
    </Frame>
  );
}

export function SavedView({ kept, place, onOpen, onRemove, onCompare, onChecklist, onCheck }: {
  kept: KeptData;
  place: KeptPlace;
  onOpen: (project: ProjectRef) => void;
  onRemove: (project: ProjectRef) => void;
  onCompare: () => void;
  onChecklist: (project: ProjectRef) => void;
  onCheck: () => void;
}) {
  const t = useWords();
  const outcomes = useOutcomes();
  const shown = kept.projects.filter((project) => project.available !== false);
  return (
    <Frame view="saved">
      <KeptWhere place={place} className="mt-2" />
      {kept.projects.length === 0 && <NothingYet place={place} onCheck={onCheck}>{t.kept.savedEmpty}</NothingYet>}
      {shown.length > 0 && (
        <>
          <ul className="mt-6 divide-y divide-crux-line border-y border-crux-line">
            {shown.map((project) => {
              const list = kept.checklists[project.id];
              const checklist = list ? t.tools.checklistWith({ progress: progress(list.items, t).label }) : t.tools.checklist;
              return (
                <li key={project.id} className="flex flex-wrap items-center justify-between gap-x-2 py-3">
                  <button type="button" onClick={() => onOpen(project)} className="-mx-3 min-h-14 min-w-0 grow basis-64 rounded-[var(--radius-control)] px-3 py-1.5 text-left transition-colors duration-150 hover:bg-crux-green-tint motion-reduce:transition-none">
                    <span className="block break-words text-[16px] font-medium text-crux-text-primary">{project.name}</span>
                    <span className="mt-0.5 block break-words text-[13px] leading-5 text-crux-text-secondary">{[outcomes?.get(project.id)?.label, project.builder, project.area].filter(Boolean).join(", ")}</span>
                  </button>
                  <div className="-ml-3 flex items-center gap-1 sm:ml-0">
                    <button type="button" onClick={() => onChecklist(project)} className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[13px] font-medium text-crux-green-dark hover:bg-crux-green-tint focus-visible:rounded-full">
                      <ListChecks aria-hidden size={16} /><span aria-hidden>{checklist}</span><span className="sr-only">{t.kept.checklistFor({ button: checklist, project: project.name })}</span>
                    </button>
                    <button type="button" onClick={() => onRemove(project)} aria-label={t.kept.removeProject({ project: project.name })} title={t.common.remove} className="inline-flex h-11 w-11 items-center justify-center rounded-full text-crux-text-secondary hover:bg-crux-bg-secondary hover:text-crux-text-primary focus-visible:rounded-full"><Trash2 aria-hidden size={17} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={onCompare} className="btn-crux btn-crux--outline mt-6"><Columns3 aria-hidden size={18} />{t.kept.compareProjects}</button>
        </>
      )}
      <Gone items={kept.projects.filter((project) => project.available === false)} label={t.common.remove} onRemove={onRemove} />
    </Frame>
  );
}

function Cell({ cell, row, project }: { cell: CompareCell; row: CompareRow; project: ProjectRef | undefined }) {
  const t = useWords();
  const check = CHECK_ORDER.find((id) => id === row.key);
  // The answering service knows these rows by their English names.
  const item = Object.hasOwn(ITEM_NAMES, row.key) ? ITEM_NAMES[row.key as keyof typeof ITEM_NAMES] : row.label;
  return (
    <>
      <span className={cn("block text-[15px] leading-6", cell.scored ? "font-semibold text-crux-text-primary" : "text-crux-text-secondary")}>{cell.text}</span>
      {cell.detail && <span className="mt-0.5 block break-words text-[13px] leading-5 text-crux-text-secondary">{cell.detail}</span>}
      {project && <AskAbout label={t.kept.compareCell({ row: row.label, project: project.name, value: cell.text })} about={check ? { type: "check", check_id: check } : { type: "item", name: item.slice(0, 60) }} projectId={project.id} className="-ml-3 hover:bg-crux-green-tint" />}
    </>
  );
}

function CompareTable({ projects, rows }: { projects: ProjectRef[]; rows: CompareRow[] }) {
  const t = useWords();
  return (
    <>
      <table className="hidden w-full table-fixed border-collapse text-left md:table">
        <caption className="sr-only">{t.kept.compareCaption({ projects: t.common.list(projects.map((project) => project.name)) })}</caption>
        <thead>
          <tr className="border-b border-crux-border">
            <th scope="col" className="w-[24%] py-3 pr-4 align-bottom text-[13px] font-medium text-crux-text-secondary">{t.kept.compareCheck}</th>
            {projects.map((project) => <th key={project.id} scope="col" className="break-words px-3 py-3 align-bottom text-[15px] font-semibold leading-5 text-crux-text-primary">{project.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-crux-line align-top">
              <th scope="row" className="py-3.5 pr-4 text-[14px] font-medium leading-6 text-crux-text-primary">{row.label}</th>
              {row.cells.map((cell, index) => <td key={projects[index]?.id ?? index} data-ask-project={projects[index]?.id} className="group/ask px-3 pb-1 pt-3.5"><Cell cell={cell} row={row} project={projects[index]} /></td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {/* Three columns do not fit a phone. There, each check lists the projects one under another. */}
      <dl className="border-t border-crux-line md:hidden">
        {rows.map((row) => (
          <div key={row.key} className="border-b border-crux-line py-4">
            <dt className="text-[15px] font-semibold text-crux-text-primary">{row.label}</dt>
            {row.cells.map((cell, index) => (
              <dd key={projects[index]?.id ?? index} data-ask-project={projects[index]?.id} className="group/ask mt-3">
                <span className="block break-words text-[13px] leading-5 text-crux-green-dark">{projects[index]?.name}</span>
                <Cell cell={cell} row={row} project={projects[index]} />
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </>
  );
}

export function CompareView({ kept: all, place, picked, onPick, onCheck }: {
  kept: KeptData;
  place: KeptPlace;
  picked: string[];
  onPick: (ids: string[]) => void;
  onCheck: () => void;
}) {
  const t = useWords();
  const kept = { projects: all.projects.filter((project) => project.available !== false) };
  // In the order of the buttons above the table, so the two read the same way.
  const chosen = kept.projects.filter((project) => picked.includes(project.id));
  const { grade, retry } = useGrades(chosen.map((project) => project.id));
  const full = chosen.length >= MAX_COMPARE;
  const hint = useId();
  const ready = chosen.flatMap((project) => {
    const state = grade(project.id);
    return state.status === "ready" ? [{ project, payload: state.payload }] : [];
  });
  // A comparison is two records side by side. The same set counts once, however often the screen is drawn.
  const beside = ready.length > 1 ? ready.map(({ project }) => project.id).sort().join() : "";
  useEffect(() => { if (beside) trackEvent("compare_opened"); }, [beside]);
  const rows = buildComparison(ready.map(({ payload }) => payload), t);

  return (
    <Frame view="compare" wide>
      <Lead>{t.kept.compareLead}</Lead>
      <KeptWhere place={place} className="mt-2" />
      {kept.projects.length === 0 ? <NothingYet place={place} onCheck={onCheck}>{t.kept.compareEmpty}</NothingYet> : (
        <>
          <div role="group" aria-label={t.kept.compareChoose} aria-describedby={hint} className="mt-6 flex flex-wrap gap-2">
            {kept.projects.map((project) => {
              const on = chosen.includes(project);
              const ids = chosen.map((item) => item.id);
              return (
                <button
                  key={project.id}
                  type="button"
                  aria-pressed={on}
                  disabled={!on && full}
                  onClick={() => onPick(on ? ids.filter((id) => id !== project.id) : [...ids, project.id])}
                  className={cn(CHOICE, on ? CHOSEN : NOT_CHOSEN, "disabled:cursor-not-allowed disabled:border-crux-border disabled:bg-white disabled:text-crux-text-muted")}
                >
                  {on && <Check aria-hidden size={16} className="shrink-0" />}<span className="min-w-0 break-words py-1">{project.name}</span>
                </button>
              );
            })}
          </div>
          <p id={hint} className="mt-3 text-[13px] leading-5 text-crux-text-secondary">
            {full ? t.kept.compareFull({ count: MAX_COMPARE })
              : kept.projects.length === 1 ? t.kept.compareOneMore
                : t.kept.compareChosen({ count: chosen.length, max: MAX_COMPARE })}
          </p>
          <div aria-live="polite">
            {chosen.map((project) => {
              const state = grade(project.id);
              if (state.status === "ready") return null;
              return (
                <div key={project.id} className="mt-4 text-[14px] leading-6 text-crux-text-primary">
                  {state.status === "loading" && <p>{t.find.finding({ project: project.name })}</p>}
                  {state.status === "absent" && <p>{t.common.labelled({ label: project.name, text: state.reason })}</p>}
                  {state.status === "failed" && <><p>{t.kept.loadFailed({ project: project.name })}</p><Retry onClick={() => retry(project.id)} /></>}
                </div>
              );
            })}
          </div>
          {ready.length > 0 && (
            <div data-ask="" className="mt-6">
              <CompareTable projects={ready.map(({ project }) => project)} rows={[...rows.result, ...rows.checks, ...rows.dates]} />
              <p className="mt-5 max-w-[68ch] text-[13px] leading-5 text-crux-text-secondary">{t.kept.compareSource}</p>
            </div>
          )}
        </>
      )}
    </Frame>
  );
}

function ChecklistRow({ item, onChange }: { item: ChecklistItem; onChange: (change: Partial<ChecklistItem>) => void }) {
  const t = useWords();
  const id = useId();
  const [noting, setNoting] = useState(false);
  return (
    <li className="py-3">
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3">
        <input id={id} type="checkbox" checked={item.done} onChange={(event) => onChange({ done: event.target.checked })} className="mt-1 h-5 w-5 shrink-0 accent-crux-green-dark" />
        <span className="min-w-0 break-words text-[15px] leading-6 text-crux-text-primary"><strong className="font-semibold">{item.label}: </strong>{item.text}</span>
      </label>
      <div className="pl-8">
        {noting || item.note ? (
          <textarea
            aria-label={t.kept.noteFor({ item: item.label })}
            value={item.note}
            maxLength={MAX_NOTE}
            rows={2}
            autoFocus={noting}
            onFocus={() => setNoting(true)}
            onBlur={() => setNoting(false)}
            onChange={(event) => onChange({ note: event.target.value })}
            placeholder={t.kept.notePlaceholder}
            className="mt-1 w-full resize-y rounded-[var(--radius-control)] border border-crux-border bg-white px-3 py-2 text-[16px] leading-6 text-crux-text-primary outline-none placeholder:text-crux-text-muted focus:border-crux-green-mid focus:ring-4 focus:ring-crux-green/15"
          />
        ) : (
          <button type="button" onClick={() => setNoting(true)} className="min-h-11 text-[13px] font-medium text-crux-green-dark underline-offset-4 hover:underline"><span aria-hidden>{t.kept.addNote}</span><span className="sr-only">{t.kept.addNoteFor({ item: item.label })}</span></button>
        )}
      </div>
    </li>
  );
}

function ProjectChecklist({ project, kept, store, onOpen, onRemove, onFailed }: {
  project: ProjectRef;
  kept: KeptData;
  store: KeptStore;
  onOpen: (project: ProjectRef) => void;
  onRemove: (project: ProjectRef) => void;
  onFailed: () => void;
}) {
  const t = useWords();
  const { grade, retry } = useGrades([project.id]);
  const state = grade(project.id);
  const payload = state.status === "ready" ? state.payload : null;
  const list = kept.checklists[project.id];
  const used = useRef(false);

  // Built from the present record, and brought up to date once each time it is opened.
  useEffect(() => {
    if (!payload) return;
    let gone = false;
    void loadWords("en").then((english) => {
      if (gone) return true;
      const before = store.get().checklists[project.id]?.items;
      const items = mergeChecklist(before ?? [], buildChecklist(payload, t, english, storedPayload(payload)));
      if (before && JSON.stringify(before) === JSON.stringify(items)) return true;
      return store.putChecklist(project, items);
    }).then((ok) => { if (!ok) onFailed(); }, onFailed);
    return () => { gone = true; };
    // Deleting the list changes `kept`, not these, so a deleted list is not built again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, store, t]);

  const change = (key: string, update: Partial<ChecklistItem>) => {
    const now = store.get().checklists[project.id];
    if (!now) return;
    const items = now.items.map((item) => (item.key === key ? { ...item, ...update } : item));
    void store.putChecklist(project, items).then((ok) => {
      if (!ok) return onFailed();
      // Once for each opening: a note is saved at every letter, and that is still one use.
      if (!used.current) trackEvent("checklist_used", { project_id: project.id });
      used.current = true;
    });
  };

  const trouble = state.status === "failed" ? t.kept.checklistStale : state.status === "absent" ? state.reason : null;
  if (!list) {
    return trouble
      ? <div className="mt-6 text-[15px] leading-6 text-crux-text-primary"><p>{trouble}</p>{state.status === "failed" && <Retry onClick={() => retry(project.id)} />}</div>
      : <p className="mt-6 text-[15px] text-crux-text-secondary">{t.kept.checklistReading({ project: project.name })}</p>;
  }

  const all = progress(list.items, t);
  return (
    <section aria-label={project.name} className="mt-6">
      <h2 className="t-h3 break-words text-crux-text-primary">{project.name}</h2>
      <p role="status" className="mt-2 text-[15px] text-crux-text-primary">{all.label}</p>
      <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-crux-bg-secondary">
        <div className="h-full origin-left rounded-full bg-crux-green transition-transform duration-300 ease-[var(--ease-crux)] motion-reduce:transition-none" style={{ transform: `scaleX(${all.total ? all.done / all.total : 0})` }} />
      </div>
      {trouble && <p className="mt-3 text-[13px] leading-5 text-crux-text-secondary">{trouble} {t.kept.checklistAsOf({ date: formatDate(list.updatedAt, t) })}</p>}
      {all.total === 0 && <p className="mt-6 text-[15px] leading-6 text-crux-text-primary">{t.kept.checklistNothing}</p>}
      {(["ask", "paper"] as const).map((group) => {
        const items = list.items.filter((item) => item.group === group);
        return items.length > 0 && (
          <div key={group} className="mt-7">
            <h3 className="flex flex-wrap items-baseline gap-x-3 text-[16px] font-semibold text-crux-text-primary">{group === "ask" ? t.kept.checklistAsk : t.kept.checklistPapers}<span className="text-[13px] font-normal text-crux-text-secondary">{progress(items, t, group).label}</span></h3>
            <ul className="mt-2 divide-y divide-crux-line border-y border-crux-line">
              {items.map((item) => <ChecklistRow key={item.key} item={item} onChange={(update) => change(item.key, update)} />)}
            </ul>
          </div>
        );
      })}
      <p className="mt-5 text-[13px] leading-5 text-crux-text-secondary">{t.kept.checklistFoot}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => onOpen(project)} className="btn-crux btn-crux--outline">{t.kept.openGrade}</button>
        <button type="button" onClick={() => onRemove(project)} className="min-h-11 rounded-full px-3 text-[14px] font-medium text-crux-text-secondary hover:text-crux-text-primary focus-visible:rounded-full">{t.kept.deleteChecklist}</button>
      </div>
    </section>
  );
}

export function ChecklistView({ kept, place, store, project, onSelect, onOpen, onRemove, onFailed, onCheck }: {
  kept: KeptData;
  place: KeptPlace;
  store: KeptStore;
  /** The one being read. It may not be kept yet: opening it is what builds it. */
  project: ProjectRef | null;
  onSelect: (project: ProjectRef) => void;
  onOpen: (project: ProjectRef) => void;
  onRemove: (project: ProjectRef) => void;
  onFailed: () => void;
  onCheck: () => void;
}) {
  const t = useWords();
  // In name order, so ticking a box never moves these buttons.
  const gone = Object.values(kept.checklists).filter((list) => list.available === false).map((list) => list.project);
  const lists = Object.values(kept.checklists).filter((list) => list.available !== false).map((list) => list.project).sort((a, b) => a.name.localeCompare(b.name));
  const current = (project && !gone.some(({ id }) => id === project.id) ? project : null) ?? lists[0] ?? null;
  return (
    <Frame view="checklist">
      <KeptWhere place={place} className="mt-2" />
      {!current ? gone.length === 0 && <NothingYet place={place} onCheck={onCheck}>{t.kept.checklistEmpty}</NothingYet> : (
        <>
          {lists.length > 1 && (
            <div role="group" aria-label={t.kept.checklistChoose} className="mt-6 flex flex-wrap gap-2">
              {lists.map((item) => (
                <button key={item.id} type="button" aria-pressed={item.id === current.id} onClick={() => onSelect(item)} className={cn(CHOICE, item.id === current.id ? CHOSEN : NOT_CHOSEN)}>
                  <span className="min-w-0 break-words py-1">{item.name}</span>
                </button>
              ))}
            </div>
          )}
          <ProjectChecklist key={current.id} project={current} kept={kept} store={store} onOpen={onOpen} onRemove={onRemove} onFailed={onFailed} />
        </>
      )}
      <Gone items={gone} label={t.kept.deleteChecklist} onRemove={onRemove} />
    </Frame>
  );
}
