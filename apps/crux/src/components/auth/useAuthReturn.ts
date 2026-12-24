"use client";

import { useSyncExternalStore } from "react";
import { peekPending, pendingReason } from "@/lib/ask/pending";
import { en } from "@/lib/ask/words/en";
import { returnPathFrom } from "@/lib/auth/return-path";

const noSubscribe = () => () => {};

/** Where this sign-in leads back to, and why it was started, when it began from a tap in the chat. */
export function useAuthReturn(): { returnTo: string | null; reason: string | null } {
  const returnTo = useSyncExternalStore(noSubscribe, () => returnPathFrom(window.location.search), () => null);
  const reason = useSyncExternalStore(noSubscribe, () => {
    const pending = returnPathFrom(window.location.search) ? peekPending() : null;
    return pending ? pendingReason(pending, en) : null;
  }, () => null);
  return { returnTo, reason };
}
