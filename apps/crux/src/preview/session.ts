"use client";

import { useSyncExternalStore } from "react";
import { parseAccount, PREVIEW_COOKIE, type PreviewAccount } from "./account";

const listeners = new Set<() => void>();

const read = () => document.cookie.split("; ").find((item) => item.startsWith(`${PREVIEW_COOKIE}=`))?.slice(PREVIEW_COOKIE.length + 1) ?? "";

export function setPreviewAccount(kind: PreviewAccount | null): void {
  document.cookie = kind
    ? `${PREVIEW_COOKIE}=${kind === "new" ? `new-${Date.now()}` : kind}; Path=/; Max-Age=86400; SameSite=Lax`
    : `${PREVIEW_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  listeners.forEach((listener) => listener());
}

/** Undefined until the browser has been asked, as with the real sign-in service. */
export function usePreviewAccount() {
  const value = useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    read,
    () => undefined,
  );
  return value === undefined ? undefined : parseAccount(value);
}
