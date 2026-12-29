"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ApiError, proof, type Loaded } from "@/lib/api";
import { onDay } from "@/lib/words";

export const Page = ({ title, lead, tools, children }: { title: string; lead?: string; tools?: ReactNode; children: ReactNode }) => (
  <main className="mx-auto w-full max-w-[1120px] px-4 pb-16 pt-6 md:px-8 md:pt-10">
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-[26px] font-bold leading-tight tracking-[-0.025em]">{title}</h1>{lead && <p className="mt-1 max-w-[62ch] text-text-2">{lead}</p>}</div>
      {tools}
    </header>
    <div className="space-y-6">{children}</div>
  </main>
);
export const Section = ({ title, note, tools, children, flush = false }: { title: string; note?: string; tools?: ReactNode; children: ReactNode; /** For tables, which bring their own space. */ flush?: boolean }) => (
  <section className="card min-w-0 overflow-hidden">
    <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4"><div><h2 className="text-[16px] font-semibold tracking-[-0.01em]">{title}</h2>{note && <p className="mt-0.5 max-w-[70ch] text-[13px] text-text-2">{note}</p>}</div>{tools}</div>
    <div className={flush ? "relative mt-2 overflow-x-auto" : "p-4"}>{children}</div>
  </section>
);
export const Say = ({ tone = "plain", children }: { tone?: "plain" | "problem" | "watch"; children: ReactNode }) => (
  <p role={tone === "problem" ? "alert" : undefined} className={`rounded-control border px-4 py-3 text-[14px] ${tone === "problem" ? "border-danger-line bg-danger-tint text-danger" : tone === "watch" ? "border-warning-line bg-warning-tint text-warning" : "border-line bg-soft text-text-2"}`}>{children}</p>
);
/** Waiting, a problem, or the content. Old content stays under a problem. */
export function Show<T>({ of, children }: { of: Loaded<T>; children: (data: T) => ReactNode }) {
  return (<>
    {of.error && <Say tone="problem">{of.error.message}{!of.error.gone && <button type="button" onClick={of.reload} className="ml-3 min-h-11 font-semibold underline underline-offset-4">Try again</button>}</Say>}
    {of.data ? children(of.data) : !of.error && <p role="status" className="py-10 text-text-2">Loading</p>}
  </>);
}
export const Stat = ({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) => (
  <div className="min-w-0 px-4 py-3.5"><p className="text-[13px] text-text-2">{label}</p><p className="mt-0.5 text-[24px] font-semibold tracking-[-0.02em]">{value}</p>{note && <p className="text-[12px] text-text-3">{note}</p>}</div>
);
/** A row of numbers in one frame, divided by lines. */
export const Stats = ({ children }: { children: ReactNode }) => <div className="card grid grid-cols-2 overflow-hidden *:shadow-[1px_1px_0_0_var(--color-line)] md:grid-cols-3 lg:grid-cols-4">{children}</div>;

export function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  const id = useId();
  return <div><label htmlFor={id} className="mb-1 block text-[12px] font-semibold text-text-2">{label}</label>
    <select id={id} className="field min-w-[130px]" value={String(value)} onChange={(e) => onChange(options.find(([v]) => String(v) === e.target.value)![0])}>{options.map(([v, text]) => <option key={String(v)} value={String(v)}>{text}</option>)}</select></div>;
}
export const DAYS = [[1, "Today"], [7, "7 days"], [30, "30 days"], [90, "90 days"]] as const;

/** One measure over days. The number under the pointer or the focused day is written above, and the same numbers are in a table for readers of the page. */
export function DayBars({ title, rows, show, since }: { title: string; /** The first counted day, said when it lies inside the period. */ since?: string | null; rows: { day: string; value: number }[]; show: (v: number) => string }) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(1e-9, ...rows.map((r) => r.value)), total = rows.reduce((s, r) => s + r.value, 0), picked = at === null ? null : rows[at];
  return (
    <figure className="min-w-0">
      <figcaption className="flex items-baseline justify-between gap-3"><span className="text-[14px] font-semibold">{title}</span>
        <span className="num text-[13px] text-text-2">{picked ? `${onDay(picked.day)}: ${show(picked.value)}` : `${show(total)} in all`}</span></figcaption>
      <div aria-hidden className="mt-3 flex h-28 items-end gap-[2px] border-b border-line" onPointerLeave={() => setAt(null)}>
        {rows.map((r, i) => <div key={r.day} className="flex h-full min-w-0 flex-1 items-end justify-center" onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
          <div className={`w-full max-w-6 rounded-t-[4px] ${at === i ? "bg-green-dark" : "bg-green-mid"}`} style={{ height: r.value > 0 ? `max(2px, ${(r.value / max) * 100}%)` : 0 }} /></div>)}
      </div>
      <div aria-hidden className="mt-1 flex justify-between text-[12px] text-text-3"><span>{rows[0] && onDay(rows[0].day)}</span><span>{rows.length > 1 && onDay(rows.at(-1)!.day)}</span></div>
      {since && rows[0]?.day === since && <p className="text-[12px] text-text-3">Counted since {onDay(since)}.</p>}
      <table className="sr-only"><caption>{title}</caption><tbody>{rows.map((r) => <tr key={r.day}><th scope="row">{onDay(r.day)}</th><td>{show(r.value)}</td></tr>)}</tbody></table>
    </figure>
  );
}
/** Names with a count each, longest first as given. The bar only helps the eye: the number is written. */
export const Ranked = ({ rows, empty, show = String }: { rows: { name: string; value: number; note?: string }[]; empty: string; show?: (v: number) => string }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return rows.length === 0 ? <p className="text-[14px] text-text-2">{empty}</p> : (
    <ul className="space-y-2.5">{rows.map((r) => <li key={r.name}><div className="flex items-baseline justify-between gap-3 text-[14px]"><span className="min-w-0 break-words">{r.name}</span><span className="num shrink-0 font-semibold">{show(r.value)}{r.note && <span className="ml-2 font-normal text-text-2">{r.note}</span>}</span></div>
      <div aria-hidden className="mt-1 h-1.5 rounded-full bg-soft"><div className="h-full rounded-full bg-green-mid" style={{ width: `${(r.value / max) * 100}%` }} /></div></li>)}</ul>
  );
};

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
    <dialog ref={box} aria-labelledby={`${id}t`} onCancel={(e) => { if (working.current) e.preventDefault(); }} onClose={closed} className="card m-auto w-[min(480px,calc(100vw-32px))] p-0 backdrop:bg-ink/40">
      <form onSubmit={go} className="space-y-4 p-5">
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
