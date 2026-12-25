"use client";

import { useSyncExternalStore } from "react";
import { readAccountSignature, watchAccount } from "@/lib/auth/account-cookie";

/** Null on the server, "" when nobody is signed in, and otherwise a text that changes with every sign-in and sign-out. */
export function useAccountSignature(): string | null {
  return useSyncExternalStore<string | null>(watchAccount, readAccountSignature, () => null);
}
