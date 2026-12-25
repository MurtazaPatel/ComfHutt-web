"use client";

import { useId, type ReactNode } from "react";

export const LINK = "inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-crux-green-dark underline-offset-4 hover:underline";

export function Part({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="border-t border-crux-line py-6">
      <h2 id={id} className="text-[16px] font-semibold leading-6 text-crux-text-primary">{title}</h2>
      {children}
    </section>
  );
}

/** A setting that is on or off, with what it means under it. */
export function Switch({ label, on, busy, onChange, children }: { label: string; on: boolean; busy: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  const id = useId();
  return (
    <>
      <div className="mt-2 flex items-center justify-between gap-5">
        <span id={id} className="text-[15px] leading-6 text-crux-text-primary">{label}</span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby={id}
          aria-describedby={`${id}-more`}
          disabled={busy}
          onClick={() => onChange(!on)}
          className="group inline-flex h-11 w-14 shrink-0 touch-manipulation items-center justify-center rounded-full focus-visible:rounded-full disabled:opacity-60"
        >
          <span aria-hidden className="flex h-7 w-12 items-center rounded-full bg-crux-text-secondary p-1 transition-colors duration-150 group-aria-checked:bg-crux-green-dark motion-reduce:transition-none">
            <span className="h-5 w-5 rounded-full bg-white transition-transform duration-150 group-aria-checked:translate-x-5 motion-reduce:transition-none" />
          </span>
        </button>
      </div>
      <p id={`${id}-more`} className="mt-1 max-w-[62ch] text-[14px] leading-6 text-crux-text-secondary">{children}</p>
    </>
  );
}
