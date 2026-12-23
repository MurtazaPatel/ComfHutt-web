"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useAuth } from "@clerk/nextjs";
import { createBrowserStore, EMPTY_KEPT, type KeptData, type KeptStore } from "@/lib/ask/kept";

export type Viewer = "checking" | "out" | "in";

const PATIENCE_MS = 4000;
const noSubscribe = () => () => {};

/** Who is looking, and what they have kept. `store` is null unless someone is signed in. */
export function useKept(): { viewer: Viewer; store: KeptStore | null; kept: KeptData } {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const [waited, setWaited] = useState(false);

  // If the sign-in service never answers, the screen must still offer signing in rather than hang.
  useEffect(() => {
    if (isLoaded !== false) return;
    const timer = setTimeout(() => setWaited(true), PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [isLoaded]);

  const store = useMemo(() => (isSignedIn && userId ? createBrowserStore(userId) : null), [isSignedIn, userId]);
  const kept = useSyncExternalStore(store?.subscribe ?? noSubscribe, store?.get ?? (() => EMPTY_KEPT), () => EMPTY_KEPT);
  return { viewer: store ? "in" : isLoaded === false && !waited ? "checking" : "out", store, kept };
}
