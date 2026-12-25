"use client";

import { useSyncExternalStore } from "react";
import { peekPending, pendingReason } from "@/lib/ask/pending";
import { en } from "@/lib/ask/words/en";
import { GOOGLE_PARAM, returnPathFrom } from "@/lib/auth/return-path";

const noSubscribe = () => () => {};

const GOOGLE_STOPPED = "Google sign-in did not finish. Try again, or use your email.";

/** Where this sign-in leads back to, why it was started, when it began from a tap in the chat, and what Google said. */
export function useAuthReturn(): { returnTo: string | null; reason: string | null; stopped: string | null } {
  const returnTo = useSyncExternalStore(noSubscribe, () => returnPathFrom(window.location.search), () => null);
  const reason = useSyncExternalStore(noSubscribe, () => {
    const pending = returnPathFrom(window.location.search) ? peekPending() : null;
    return pending ? pendingReason(pending, en) : null;
  }, () => null);
  const stopped = useSyncExternalStore(noSubscribe, () => (new URLSearchParams(window.location.search).get(GOOGLE_PARAM) === "stopped" ? GOOGLE_STOPPED : null), () => null);
  return { returnTo, reason, stopped };
}
