"use client";

import { useCallback, useEffect, useMemo, type ReactNode } from "react";
import { PREVIEW_GOOGLE, readPreviewAccount, setPreviewAccount, usePreviewAccount } from "./session";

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

/** The one account of the preview, in the shape the app reads it from the real service. */
export function useClerk() {
  const account = usePreviewAccount();
  return useMemo(() => {
    const read = (): Client => {
      const now = readPreviewAccount();
      return { sessions: now ? [{ id: now.id, status: "active", user: { id: now.id } }] : [], lastActiveSessionId: now?.id ?? null, reload: async () => read() };
    };
    return { signOut, loaded: account !== undefined, client: account === undefined ? undefined : read() };
  }, [account]);
}

interface Client {
  sessions: { id: string; status: string; user: { id: string } }[];
  lastActiveSessionId: string | null;
  reload: () => Promise<Client>;
}

/** As the service does: on to making the account, or to the sign-in page when nothing was started. */
export function AuthenticateWithRedirectCallback({ signInUrl = "/signin", continueSignUpUrl = "/signup" }: { signInUrl?: string; continueSignUpUrl?: string }) {
  useEffect(() => {
    window.location.replace(sessionStorage.getItem(PREVIEW_GOOGLE) ? continueSignUpUrl : signInUrl);
  }, [signInUrl, continueSignUpUrl]);
  return null;
}

export function UserButton() {
  return (
    <button type="button" onClick={() => void signOut()} aria-label="Preview account: sign out" title="Preview account: sign out" className="flex h-8 w-8 items-center justify-center rounded-full bg-crux-ink text-[11px] font-semibold text-crux-ink-text">
      PA
    </button>
  );
}

export function ClerkProvider({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}
