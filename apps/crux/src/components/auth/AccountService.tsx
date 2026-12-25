"use client";

import { useEffect, useRef } from "react";
import { ClerkProvider, useClerk } from "@clerk/nextjs";
import { clearSigningIn, readAccountSignature } from "@/lib/auth/account-cookie";

/** The account the service confirmed, and the cookie it was confirmed under. `id` is null when nobody is signed in. */
export interface ConfirmedAccount {
  id: string | null;
  signature: string;
  signOut: (options: { redirectUrl: string }) => Promise<unknown>;
}

export interface AccountServiceProps {
  signature: string;
  onConfirm: (account: ConfirmedAccount) => void;
}

const running = () => Boolean((globalThis as { Clerk?: { loaded?: boolean } }).Clerk?.loaded);

function Confirm({ signature, onConfirm }: AccountServiceProps) {
  const clerk = useClerk();
  const { loaded, client } = clerk;
  /** What the service holds in memory was read just now, not on an earlier page. */
  const fresh = useRef<boolean | null>(null);
  const confirmed = useRef<string | null>(null);

  useEffect(() => { fresh.current ??= !running(); }, []);

  useEffect(() => {
    if (!loaded || !client || confirmed.current === signature) return;
    let gone = false;
    const trust = fresh.current;
    fresh.current = false;
    void (async () => {
      // The cookie changed since the service last asked: another tab signed in or out. Ask again rather than trust memory.
      const now = trust ? client : await client.reload();
      if (gone) return;
      const session = now.sessions.find((item) => item.id === now.lastActiveSessionId && item.status === "active");
      const id = session?.user?.id ?? null;
      if (!id) clearSigningIn();
      // Read again: the service writes the cookie itself when it learns something new, and this answer is newer still.
      const under = readAccountSignature();
      if (id && under !== "returning") clearSigningIn();
      confirmed.current = under;
      onConfirm({ id, signature: under, signOut: (options) => clerk.signOut(options) });
    })().catch(() => {}); // Not confirmed. The page stops waiting by itself and offers signing in.
    return () => { gone = true; };
    // `client` is replaced as the service refreshes itself; only a new cookie or the service getting ready asks again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, signature]);

  return null;
}

/**
 * The sign-in service, loaded beside a page instead of around it. It draws nothing and passes the confirmed account
 * out, so a page that is already in use is never rebuilt when it arrives.
 */
export default function AccountService(props: AccountServiceProps) {
  return <ClerkProvider prefetchUI={false}><Confirm {...props} /></ClerkProvider>;
}
