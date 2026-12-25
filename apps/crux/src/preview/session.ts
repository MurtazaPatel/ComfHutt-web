"use client";

import { useSyncExternalStore } from "react";
import { parseAccount, PREVIEW_COOKIE, type PreviewAccount } from "./account";

/** Set while someone is "at Google". */
export const PREVIEW_GOOGLE = "crux-preview-google";

const listeners = new Set<() => void>();

const read = () => document.cookie.split("; ").find((item) => item.startsWith(`${PREVIEW_COOKIE}=`))?.slice(PREVIEW_COOKIE.length + 1) ?? "";

export const readPreviewAccount = () => parseAccount(read());

/** The real service leaves this cookie, and public pages read it instead of loading the service. */
export function syncPreviewCookie(): void {
  const has = /(?:^|; )__client_uat=[1-9]/.test(document.cookie);
  if (has !== Boolean(readPreviewAccount())) document.cookie = `__client_uat=${has ? 0 : Math.floor(Date.now() / 1000)}; Path=/; SameSite=Lax`;
}

export function setPreviewAccount(kind: PreviewAccount | null): void {
  document.cookie = kind
    ? `${PREVIEW_COOKIE}=${kind === "new" ? `new-${Date.now()}` : kind}; Path=/; Max-Age=86400; SameSite=Lax`
    : `${PREVIEW_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  document.cookie = `__client_uat=${kind ? Math.floor(Date.now() / 1000) : 0}; Path=/; SameSite=Lax`;
  sessionStorage.removeItem(PREVIEW_GOOGLE);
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
