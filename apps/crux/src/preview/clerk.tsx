"use client";

import Link from "next/link";
import { useCallback, useMemo, type ReactNode } from "react";
import { setPreviewAccount, usePreviewAccount } from "./session";

/**
 * Stands in for "@clerk/nextjs" in the local preview only (see next.config.ts). It covers the parts this
 * app uses and nothing else. No password, session or token here is real, and no server accepts them.
 */
async function signOut(options?: { redirectUrl?: string }) {
  setPreviewAccount(null);
  window.location.href = options?.redirectUrl ?? "/";
}

export function useAuth() {
  const account = usePreviewAccount();
  const id = account?.id ?? null;
  const getToken = useCallback(async () => id, [id]);
  return useMemo(() => ({ isLoaded: account !== undefined, isSignedIn: Boolean(id), userId: id, getToken, signOut }), [account, id, getToken]);
}

export const useClerk = () => ({ signOut });

export function UserButton() {
  return (
    <button type="button" onClick={() => void signOut()} aria-label="Preview account: sign out" title="Preview account: sign out" className="flex h-8 w-8 items-center justify-center rounded-full bg-crux-ink text-[11px] font-semibold text-crux-ink-text">
      PA
    </button>
  );
}

export function ClerkProvider({ children }: { children: ReactNode }) {
  const account = usePreviewAccount();
  return (
    <>
      {children}
      <Link href="/preview-map" className="fixed right-0 top-20 z-[60] rounded-l-lg border border-r-0 border-crux-border bg-white px-1 py-3 text-[11px] font-medium leading-4 max-sm:px-0 max-sm:text-[10px] text-crux-text-secondary shadow-[var(--shadow-premium-sm)] [writing-mode:vertical-rl] hover:text-crux-green-dark print:hidden">
        {account ? "All pages, signed in" : "All pages"}
      </Link>
    </>
  );
}
