"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { aboutStore, needFrom, NOTHING, type About, type AboutStore } from "@/lib/ask/about-me";
import { needChoice } from "@/lib/ask/starts";

const noSubscribe = () => () => {};

/**
 * The five questions: opened by themselves only for someone who has just made an account and is not in the middle of
 * something. Everyone else gets one small invitation. Decided once, when it is known, so nothing opens later by surprise.
 */
export function useAbout(accountId: string | null, free: boolean): {
  store: AboutStore | null;
  about: About | null;
  showing: "questions" | "invitation" | null;
  show: (what: "questions" | "invitation" | null) => void;
} {
  const store = useMemo(() => aboutStore(accountId), [accountId]);
  const { value, newcomer } = useSyncExternalStore(store?.subscribe ?? noSubscribe, store?.get ?? (() => NOTHING), () => NOTHING);
  const [showing, show] = useState<"questions" | "invitation" | null>(null);
  const [decidedFor, setDecidedFor] = useState<string | null>(null);
  if (decidedFor !== null && decidedFor !== accountId) {
    setDecidedFor(null);
    show(null);
  } else if (value && decidedFor === null) {
    setDecidedFor(accountId);
    if (!value.seen) show(newcomer && free ? "questions" : "invitation");
  }

  // What they told us stands in for a choice they have not made here. A choice made here is never changed.
  const need = needFrom(value);
  const given = useRef<typeof need>(null);
  useEffect(() => {
    if (needChoice.get() === given.current) needChoice.set(need);
    given.current = need;
  }, [need]);

  return { store, about: value, showing, show };
}
