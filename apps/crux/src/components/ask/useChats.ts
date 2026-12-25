"use client";

import { createContext, useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { chatStore, NO_CHATS, type ChatList, type ChatStore } from "@/lib/ask/chats";
import type { Viewer } from "./useKept";

/** Whether answers go into the account. "unknown": nothing may be promised either way. */
export type Saving = "yes" | "no" | "unknown";
export const SavingContext = createContext<Saving>("no");

/** A question asked while the sign-in service is still answering waits this long for it, so that it is saved. */
const WHO_MS = 2500;
const LOOK_MS = 50;
const noSubscribe = () => () => {};

export function useChats(viewer: Viewer, accountId: string | null): {
  store: ChatStore | null;
  list: ChatList;
  saving: Saving;
  /** The store once it is certain who is there, or null for nobody. */
  settled: () => Promise<ChatStore | null>;
} {
  const store = useMemo(() => chatStore(accountId), [accountId]);
  const list = useSyncExternalStore(store?.subscribe ?? noSubscribe, store?.get ?? (() => NO_CHATS), () => NO_CHATS);
  const now = useRef({ viewer, store });
  useEffect(() => { now.current = { viewer, store }; }, [viewer, store]);
  const settled = useCallback(async () => {
    const until = Date.now() + WHO_MS;
    while (now.current.viewer === "checking" && Date.now() < until) await new Promise((resolve) => { setTimeout(resolve, LOOK_MS); });
    return now.current.store;
  }, []);
  // A list that could not be read does not mean that nothing is saved.
  const saving = viewer === "out" ? "no" : list.status !== "ready" || list.saving === null ? "unknown" : list.saving ? "yes" : "no";
  return { store, list, saving, settled };
}
