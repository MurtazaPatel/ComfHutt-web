"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ApiError, proof, type Loaded } from "@/lib/api";

export const Page = ({ title, lead, tools, children }: { title: string; lead?: ReactNode; tools?: ReactNode; children: ReactNode }) => (
  <main className="mx-auto w-full max-w-[1160px] px-4 pb-16 pt-6 md:px-9 md:pt-8">
    <header className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="min-w-0"><h1 className="text-[26px] font-bold leading-tight tracking-[-0.03em]">{title}</h1>{lead && <p className="mt-1 max-w-[62ch] text-[14px] text-text-2">{lead}</p>}</div>
      {tools}
    </header>
    <div className="space-y-4">{children}</div>
  </main>
);
export const Section = ({ title, note, tools, children, flush = false }: { title: string; note?: string; tools?: ReactNode; children: ReactNode; /** For tables, which bring their own space. */ flush?: boolean }) => (
  <section className="card min-w-0 overflow-hidden">
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5"><div><h2 className="text-[16px] font-semibold tracking-[-0.015em]">{title}</h2>{note && <p className="mt-0.5 max-w-[70ch] text-[13px] text-text-2">{note}</p>}</div>{tools}</div>
    <div className={flush ? "relative mt-2 overflow-x-auto" : "p-5"}>{children}</div>
  </section>
);
/** What a table or list says when it holds nothing. */
export const Nothing = ({ children }: { children: ReactNode }) => <p className="px-5 pb-5 pt-2 text-[14px] text-text-2">{children}</p>;
export const Say = ({ tone = "plain", children }: { tone?: "plain" | "problem" | "watch"; children: ReactNode }) => (
  <p role={tone === "problem" ? "alert" : undefined} className={`rounded-control border px-4 py-3 text-[14px] ${tone === "problem" ? "border-danger-line bg-danger-tint text-danger" : tone === "watch" ? "border-warning-line bg-warning-tint text-warning" : "border-line bg-side text-text-2"}`}>{children}</p>
);
const Waiting = () => (
  <div role="status"><span className="sr-only">Loading</span>
    <div aria-hidden className="animate-pulse space-y-4"><div className="h-64 rounded-card bg-soft" /><div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-card bg-soft" />)}</div></div></div>
);
/** Waiting, a problem, or the content. Old content stays under a problem. */
export function Show<T>({ of, children }: { of: Loaded<T>; children: (data: T) => ReactNode }) {
  return (<>
    {of.error && <Say tone="problem">{of.error.message}{!of.error.gone && <button type="button" onClick={of.reload} className="ml-3 min-h-11 font-semibold underline underline-offset-4">Try again</button>}</Say>}
    {of.data ? children(of.data) : !of.error && <Waiting />}
  </>);
}
export const Stat = ({ label, value, note, children }: { label: string; value: ReactNode; note?: ReactNode; children?: ReactNode }) => (
  <div className="card flex min-w-0 flex-col px-4 py-4 sm:px-[18px]"><p className="text-[13px] font-medium text-text-2">{label}</p><p className="mt-1 break-words text-[24px] font-semibold leading-tight tracking-[-0.03em]">{value}</p>{note && <p className="mt-1 text-[12.5px] text-text-2">{note}</p>}{children && <div className="mt-auto pt-3">{children}</div>}</div>
);
export const Stats = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">{children}</div>;

/** A few choices side by side. Real radio buttons, so the arrow keys work. */
export function Seg<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <fieldset className="min-w-0 max-w-full overflow-x-auto rounded-[12px] bg-soft p-1"><legend className="sr-only">{label}</legend>
      <div className="flex w-max min-w-full">{options.map(([v, text]) => <label key={String(v)} className="flex min-h-10 flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-[9px] px-2.5 text-[13px] sm:px-3.5 font-medium text-text-2 hover:text-text has-checked:bg-white has-checked:font-semibold has-checked:text-text has-checked:shadow-[0_1px_3px_rgb(0_0_0/.12)] has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-green-mid">
        <input type="radio" name={id} className="sr-only" checked={v === value} onChange={() => onChange(v)} />{text}</label>)}</div>
    </fieldset>
  );
}
export function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  const id = useId();
  return <div><label htmlFor={id} className="mb-1 block text-[12px] font-semibold text-text-2">{label}</label>
    <select id={id} className="field min-w-[130px]" value={String(value)} onChange={(e) => onChange(options.find(([v]) => String(v) === e.target.value)![0])}>{options.map(([v, text]) => <option key={String(v)} value={String(v)}>{text}</option>)}</select></div>;
}
export const DAYS = [[1, "Today"], [7, "7 days"], [30, "30 days"], [90, "90 days"]] as const;

/** Names with a count each, longest first as given. The bar only helps the eye: the number is written. */
export const Ranked = ({ rows, empty, show = String }: { rows: { name: string; value: number; note?: string }[]; empty: string; show?: (v: number) => string }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return rows.length === 0 ? <p className="text-[14px] text-text-2">{empty}</p> : (
    <ul className="space-y-2.5">{rows.map((r) => <li key={r.name}><div className="flex items-baseline justify-between gap-3 text-[14px]"><span className="min-w-0 break-words">{r.name}</span><span className="num shrink-0 font-semibold">{show(r.value)}{r.note && <span className="ml-2 font-normal text-text-2">{r.note}</span>}</span></div>
      <div aria-hidden className="mt-1.5 h-1.5 rounded-full bg-soft"><div className="h-full rounded-full bg-green-mid" style={{ width: `${(r.value / max) * 100}%` }} /></div></li>)}</ul>
  );
};

/** The "•••" at the end of a line. The browser's own popover: it lies over everything and closes by Escape or a press beside it. */
export function More({ label, items }: { label: string; items: { text: string; label: string; danger?: boolean; onDo: () => void }[] }) {
  const id = useId(), list = useRef<HTMLDivElement>(null);
  const place = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), box = list.current;
    if (!box) return;
    const high = items.length * 44 + 14, below = r.bottom + high < window.innerHeight;
    box.style.top = `${(below ? r.bottom + 4 : r.top - high - 4) + window.scrollY}px`;
    box.style.left = `${Math.max(8, r.right - 232) + window.scrollX}px`;
  };
  return (<>
    <button type="button" className="inline-grid size-11 cursor-pointer place-items-center rounded-control text-text-2 hover:bg-soft hover:text-text" aria-label={label} popoverTarget={id} onClick={place}>
      <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="currentColor"><circle cx="4" cy="10" r="1.6" /><circle cx="10" cy="10" r="1.6" /><circle cx="16" cy="10" r="1.6" /></svg></button>
    <div ref={list} id={id} popover="auto" className="card absolute inset-auto m-0 w-[232px] p-1.5 text-left shadow-xl">
      {items.map((i) => <button key={i.text} type="button" aria-label={i.label} className={`flex min-h-11 w-full cursor-pointer items-center rounded-[9px] px-3 text-left text-[14px] font-medium hover:bg-soft ${i.danger ? "text-danger" : ""}`} onClick={() => { list.current?.hidePopover?.(); i.onDo(); }}>{i.text}</button>)}
    </div>
  </>);
}

/**
 * Asks why before a change, and stays open with the message when the change did not work. While the sign-in service asks who is there, this window is
 * closed and keeps what was typed: only one window can be on top. It comes back when that is over.
 */
export function Ask({ title, text, action, danger = false, children, ready = true, onDo, onClose }: { title: string; text?: string; action: string; danger?: boolean; children?: ReactNode; ready?: boolean; onDo: (reason: string) => Promise<unknown>; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), id = useId(), working = useRef(false), away = useRef(false), opener = useRef<Element | null>(null);
  const [reason, setReason] = useState(""), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null), [aside, setAside] = useState(false);
  useEffect(() => {
    opener.current ??= document.activeElement;
    box.current?.showModal();
    // The browser gives the focus back to what had it at the last opening, which may have been a part of the other window.
    return () => { if (opener.current instanceof HTMLElement) opener.current.focus(); };
  }, []);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = proof.listen((open) => {
      clearTimeout(timer);
      if (open && working.current) { away.current = true; setAside(true); box.current?.close(); }
      // Not in the same moment: the Escape that closed the other window would close this one too.
      else if (!open && away.current) timer = setTimeout(() => { away.current = false; setAside(false); box.current?.showModal(); });
    });
    return () => { stop(); clearTimeout(timer); };
  }, []);
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    if (working.current) return;
    working.current = true; setBusy(true); setProblem(null);
    try { await onDo(reason.trim()); onClose(); } catch (error) { setProblem(error instanceof ApiError ? error.message : "This did not work."); working.current = false; setBusy(false); }
  };
  const closed = () => {
    if (away.current || box.current?.open) return;
    // A change on its way cannot be called back, so the window waits for its answer even when the browser closes it.
    if (working.current) box.current?.showModal(); else onClose();
  };
  return (<>
    <dialog ref={box} aria-labelledby={`${id}t`} onCancel={(e) => { if (working.current) e.preventDefault(); }} onClose={closed} className="card m-auto w-[min(480px,calc(100vw-32px))] p-0 shadow-2xl backdrop:bg-ink/40">
      <form onSubmit={go} className="space-y-4 p-6">
        <div><h2 id={`${id}t`} className="text-[18px] font-bold tracking-[-0.015em]">{title}</h2>{text && <p className="mt-1 text-[14px] text-text-2">{text}</p>}</div>
        {children}
        <div><label htmlFor={`${id}r`} className="mb-1 block text-[13px] font-semibold">Why</label>
          <textarea id={`${id}r`} className="field" rows={2} minLength={5} maxLength={300} required value={reason} onChange={(e) => setReason(e.target.value)} />
          <p className="mt-1 text-[12px] text-text-3">Kept in the history for good. Do not write about a buyer here.</p></div>
        {problem && <Say tone="problem">{problem}</Say>}
        <div className="flex justify-end gap-2"><button type="button" className="btn" disabled={busy} onClick={() => box.current?.close()}>Cancel</button>
          <button type="submit" className={`btn ${danger ? "btn-danger" : "btn-main"}`} disabled={busy || !ready || reason.trim().length < 5}>{busy ? "One moment" : action}</button></div>
      </form>
    </dialog>
    {/* Under the other window, over the page: nothing else can be pressed meanwhile, and there is a way back if that window never comes. */}
    {aside && <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 p-4">
      <div role="status" className="card flex w-[min(480px,100%)] flex-wrap items-center justify-between gap-3 p-4 text-[14px]"><p>Confirm that it is you in the window that opens. Nothing is changed until then.</p>
        <button type="button" className="btn" onClick={() => proof.giveUp()}>Go back</button></div>
    </div>}
  </>);
}
