"use client";

import { useCallback, type ReactNode } from "react";

/** Stands in for "@clerk/nextjs" in the local preview only (next.config.ts). Nobody is signed in to anything. */
export const ClerkProvider = ({ children }: { children?: ReactNode }) => <>{children}</>;
export const SignIn = () => <p>The sign-in form of the sign-in service stands here.</p>;
export const useClerk = () => ({ signOut: async () => {} });

/**
 * The window that asks who is there, put at the end of the body as the real one is: over the page by its z-index only, with the focus kept
 * inside, closed by Escape, by its cross and by a press beside it. Any code is right.
 */
function askWhoIsThere(yes: () => void, no: () => void): void {
  const before = document.activeElement, back = document.createElement("div");
  back.id = "stand-in-proof";
  back.style.cssText = "position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgb(0 0 0/.55);padding:16px";
  back.innerHTML = `<form role="dialog" aria-modal="true" aria-label="Verification required" style="box-sizing:border-box;width:min(400px,100%);background:#fff;border-radius:12px;padding:24px;display:grid;gap:12px">
    <button type="button" aria-label="Close modal" style="justify-self:end;min-width:44px;min-height:44px">✕</button>
    <strong>Verification required</strong><span>TEST. Stands in for the window of the sign-in service.</span>
    <label>Code <input inputmode="numeric" autocomplete="off" style="width:100%;box-sizing:border-box;min-height:44px;border:1px solid #888;border-radius:8px;padding:0 12px"></label>
    <button type="submit" style="min-height:44px;background:#222;color:#fff;border-radius:8px">Continue</button></form>`;
  const form = back.querySelector("form")!, all = () => [...form.querySelectorAll<HTMLElement>("button, input")];
  const end = (then: () => void) => { then(); back.remove(); if (before instanceof HTMLElement) before.focus(); };
  form.addEventListener("submit", (e) => { e.preventDefault(); if (form.querySelector("input")!.value) end(yes); });
  form.querySelector("button")!.addEventListener("click", () => end(no));
  back.addEventListener("pointerdown", (e) => { if (e.target === back) end(no); });
  back.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return end(no);
    const items = all(), at = items.indexOf(document.activeElement as HTMLElement);
    if (e.key !== "Tab") return;
    e.preventDefault();
    items[(at + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
  });
  document.body.append(back);
  form.querySelector("input")!.focus();
}

/** The steps of the real one (@clerk/shared 4.44, createReverificationHandler): send, and after a proof send once more. Cancelled: an error. */
export function useReverification<A extends unknown[], R>(run: (...args: A) => Promise<R>): (...args: A) => Promise<R> {
  return useCallback(async (...args: A) => {
    const first = await run(...args), hint = (first as { clerk_error?: { type?: string; reason?: string } } | null)?.clerk_error;
    if (hint?.type !== "forbidden" || hint.reason !== "reverification-error") return first;
    await new Promise<void>((yes, no) => askWhoIsThere(yes, () => no(new Error("User cancelled attempted verification"))));
    return run(...args);
  }, [run]);
}
