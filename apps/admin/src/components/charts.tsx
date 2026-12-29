"use client";

import { useId, useState } from "react";
import { onDay } from "@/lib/words";

export interface Point { day: string; value: number }
type Show = (v: number) => string;

/** The same numbers for readers of the page, who cannot see the drawing. */
const Table = ({ title, rows, show }: { title: string; rows: Point[]; show: Show }) => (
  <div className="sr-only"><table><caption>{title}</caption><tbody>{rows.map((r) => <tr key={r.day}><th scope="row">{onDay(r.day)}</th><td>{show(r.value)}</td></tr>)}</tbody></table></div>
);
/** Which point is nearest to the pointer, from 0 to n - 1. */
const nearest = (e: React.PointerEvent<HTMLElement>, n: number) => { const r = e.currentTarget.getBoundingClientRect(); return Math.min(n - 1, Math.max(0, Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * (n - 1)))); };

const W = 1000, H = 100, TOP = 6;
/** Zero is the floor. Curves level out at each point, so the line never goes above or below a real number. */
const curve = (p: [number, number][]) => p.map(([x, y], i) => { if (i === 0) return `M${x} ${y}`; const [a, b] = p[i - 1], mid = (a + x) / 2; return `C${mid} ${b} ${mid} ${y} ${x} ${y}`; }).join(" ");

/** One measure over days. The last day is today: not over, so its part is dashed. */
export function DayLine({ title, rows, show, small = false }: { title: string; rows: Point[]; show: Show; /** Beside a number: no labels, no pointer. */ small?: boolean }) {
  const id = useId(), [at, setAt] = useState<number | null>(null);
  const max = Math.max(1e-9, ...rows.map((r) => r.value)), n = rows.length, x = (i: number) => (n < 2 ? W : (i * W) / (n - 1)), y = (v: number) => H - (v / max) * (H - TOP);
  const points = rows.map((r, i): [number, number] => [x(i), y(r.value)]), whole = points.slice(0, -1), end = at ?? n - 2, dot = points[end];
  if (n < 3) return (<>{!small && <p className="py-10 text-center text-[14px] text-text-2">The line starts after two full days.</p>}<Table title={title} rows={rows} show={show} /></>);
  const step = Math.ceil((n - 1) / 4), labels = small ? [] : [0, 1, 2, 3].map((k) => k * step).filter((i) => i <= (n - 1) * 0.78); // Room for "Today" on a phone.
  return (
    <figure className="min-w-0">
      <div aria-hidden className={`relative ${small ? "h-10" : "h-44 touch-pan-y md:h-56"}`} onPointerMove={small ? undefined : (e) => setAt(nearest(e, n))} onPointerDown={small ? undefined : (e) => setAt(nearest(e, n))} onPointerLeave={() => setAt(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" fill="none">
          <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--color-green-mid)" stopOpacity=".22" /><stop offset="1" stopColor="var(--color-green-mid)" stopOpacity="0" /></linearGradient></defs>
          {(small ? [1] : [0, 1 / 3, 2 / 3, 1]).map((k) => <line key={k} x1="0" x2={W} y1={TOP + k * (H - TOP)} y2={TOP + k * (H - TOP)} stroke="var(--color-line)" vectorEffect="non-scaling-stroke" />)}
          <path d={`${curve(whole)} L${whole.at(-1)![0]} ${H} L0 ${H}Z`} fill={`url(#${id})`} />
          <path d={curve(whole)} stroke="var(--color-green-mid)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          {!small && <path d={curve(points.slice(-2))} stroke="var(--color-green-mid)" strokeWidth="2" strokeDasharray="3 5" strokeLinecap="round" opacity=".6" vectorEffect="non-scaling-stroke" />}
          {at !== null && <line x1={dot[0]} x2={dot[0]} y1="0" y2={H} stroke="var(--color-edge)" vectorEffect="non-scaling-stroke" />}
        </svg>
        {!small && <span className="absolute left-0 top-0 rounded bg-white/85 pr-1.5 text-[12px] text-text-3">{show(max < 1e-6 ? 0 : max)}</span>}
        <i className={`absolute rounded-full border-2 border-white bg-green-mid ${small ? "size-2.5" : "size-3"} -translate-x-1/2 -translate-y-1/2`} style={{ left: `${dot[0] / 10}%`, top: `${dot[1]}%` }} />
        {at !== null && <p className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-control bg-ink px-3 py-1.5 text-[13px] text-white" style={{ left: `${dot[0] / 10}%`, transform: `translateX(${dot[0] < W / 2 ? "10px" : "calc(-100% - 10px)"})` }}><b className="num font-semibold">{show(rows[at].value)}</b> <span className="opacity-75">{at === n - 1 ? "today so far" : onDay(rows[at].day)}</span></p>}
      </div>
      {!small && <div aria-hidden className="relative mt-2 h-5 text-[12px] text-text-3">{labels.map((i) => <span key={i} className={`absolute whitespace-nowrap ${i === 0 ? "" : "-translate-x-1/2"}`} style={{ left: `${x(i) / 10}%` }}>{onDay(rows[i].day)}</span>)}<span className="absolute right-0">Today</span></div>}
      <Table title={title} rows={rows} show={show} />
    </figure>
  );
}

/** A few bars, each named by its first day. The last one is written out; another one is while the pointer is on it. */
export function Bars({ title, rows, show, each }: { title: string; rows: Point[]; show: Show; each: "day" | "week" }) {
  const [at, setAt] = useState<number | null>(null), max = Math.max(1e-9, ...rows.map((r) => r.value)), here = at ?? rows.length - 1, shown = rows[here];
  const name = (d: string) => (each === "week" ? `week from ${onDay(d)}` : onDay(d));
  return (
    <figure className="min-w-0">
      <figcaption className="flex items-baseline justify-between gap-3"><span className="text-[16px] font-semibold tracking-[-0.01em]">{title}</span>{shown && <span className="num text-[13px] text-text-2"><b className="font-semibold text-text">{show(shown.value)}</b>, {name(shown.day)}</span>}</figcaption>
      {!shown ? <p className="mt-4 text-[14px] text-text-2">No full day yet.</p> : <>
        <div aria-hidden className="mt-4 flex h-[170px] items-end gap-[3px] border-b border-line sm:gap-2" onPointerLeave={() => setAt(null)}>
          {rows.map((r, i) => <div key={r.day} className="flex h-full min-w-0 flex-1 items-end justify-center" onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
            <div className={`w-full max-w-16 rounded-t-[5px] bg-green-mid ${i === here ? "" : "opacity-45"}`} style={{ height: r.value > 0 ? `max(2px, ${(r.value / max) * 100}%)` : 0 }} /></div>)}
        </div>
        <div aria-hidden className="mt-2 flex justify-between text-[12px] text-text-3"><span>{onDay(rows[0].day)}</span>{rows.length > 1 && <span>{onDay(rows.at(-1)!.day)}</span>}</div></>}
      <Table title={title} rows={rows} show={show} />
    </figure>
  );
}
