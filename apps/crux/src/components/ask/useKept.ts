"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { AccountServiceProps, ConfirmedAccount } from "@/components/auth/AccountService";
import { useAccountSignature } from "@/hooks/useAccountSignature";
import { settleVisits } from "@/lib/ask/last-visit";
import { peekPending } from "@/lib/ask/pending";
import { EMPTY_KEPT, NOWHERE, type KeptData, type KeptPlace, type KeptStore } from "@/lib/ask/kept";
import { accountStore, clearOthers } from "@/lib/ask/kept-account";

export type Viewer = "checking" | "out" | "in";

const PATIENCE_MS = 4000;
const IDLE_MS = 2500;
const noSubscribe = () => () => {};

export interface Kept {
  viewer: Viewer;
  /** Null unless the service has confirmed who is signed in. */
  store: KeptStore | null;
  accountId: string | null;
  kept: KeptData;
  /** Whether it is in the account yet. */
  place: KeptPlace;
  signOut: ConfirmedAccount["signOut"] | null;
  /** Given to AccountService when it should be loaded, otherwise null. */
  service: AccountServiceProps | null;
}

/**
 * Who is looking, and what they have kept.
 *
 * Someone signed out costs nothing: a cookie says so, and the sign-in service is not loaded. For anyone who may be
 * signed in it loads when the page is quiet, or at once when `urgent`. An account counts only under the cookie it
 * was confirmed with, so signing out or changing account in another tab empties the list before anything else.
 */
export function useKept(urgent: boolean): Kept {
  const signature = useAccountSignature();
  const [account, setAccount] = useState<ConfirmedAccount | null>(null);
  const [quiet, setQuiet] = useState(false);
  const [waitedFor, setWaitedFor] = useState<string | null>(null);
  /** Signing out empties the cookie before it is finished, and the service has to stay until it is. */
  const [leaving, setLeaving] = useState(false);

  const maybeIn = Boolean(signature);
  const wanted = maybeIn && (quiet || urgent);
  const confirmed = account && account.signature === signature ? account : null;

  useEffect(() => {
    if (!maybeIn || quiet) return;
    // Back from signing in with a tap to finish: no reason to wait for a quiet moment.
    if (peekPending()) {
      const now = setTimeout(setQuiet, 0, true);
      return () => clearTimeout(now);
    }
    if (typeof window.requestIdleCallback !== "function") {
      const timer = setTimeout(setQuiet, IDLE_MS, true);
      return () => clearTimeout(timer);
    }
    const idle = window.requestIdleCallback(() => setQuiet(true), { timeout: IDLE_MS });
    return () => window.cancelIdleCallback(idle);
  }, [maybeIn, quiet]);

  // If the sign-in service never answers, the screen must still offer signing in rather than hang.
  useEffect(() => {
    if (!wanted || !signature || confirmed) return;
    const timer = setTimeout(setWaitedFor, PATIENCE_MS, signature);
    return () => clearTimeout(timer);
  }, [wanted, signature, confirmed]);

  const id = confirmed?.id ?? null;
  const store = useMemo(() => (id ? accountStore(id) : null), [id]);
  const kept = useSyncExternalStore(store?.subscribe ?? noSubscribe, store?.get ?? (() => EMPTY_KEPT), () => EMPTY_KEPT);
  const place = useSyncExternalStore(store?.subscribe ?? noSubscribe, store?.place ?? (() => NOWHERE), () => NOWHERE);
  const known = signature === "" || confirmed !== null;
  useEffect(() => {
    if (!known) return;
    clearOthers(id);
    settleVisits(id);
  }, [known, id]);
  const checking = signature === null || (maybeIn && !confirmed && waitedFor !== signature);
  const signOut: ConfirmedAccount["signOut"] = async (options) => {
    setLeaving(true);
    try {
      return await confirmed?.signOut(options);
    } finally {
      setLeaving(false);
    }
  };
  return {
    viewer: store ? "in" : checking ? "checking" : "out",
    store, accountId: id, kept, place,
    signOut: store ? signOut : null,
    service: wanted || leaving ? { signature: signature ?? "", onConfirm: setAccount } : null,
  };
}
