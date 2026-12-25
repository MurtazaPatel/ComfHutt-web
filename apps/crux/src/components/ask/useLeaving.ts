"use client";

import { useState } from "react";
import { CHAT_HOME } from "@/config/ask";
import { useWords } from "@/lib/ask/words";
import type { Kept } from "./useKept";

/** The sign-out button, in the menu and in Settings. `signOut` answers false when it stopped to ask about unsent changes. */
export function useLeaving(signOut: NonNullable<Kept["signOut"]>) {
  const t = useWords();
  const [state, setState] = useState<"ready" | "leaving" | "failed">("ready");
  return {
    label: state === "leaving" ? t.menu.signingOut : state === "failed" ? t.menu.signOutFailed : t.menu.signOut,
    button: {
      type: "button" as const,
      disabled: state === "leaving",
      onClick: () => {
        setState("leaving");
        void signOut({ redirectUrl: CHAT_HOME }).then((left) => { if (left === false) setState("ready"); }, () => setState("failed"));
      },
    },
  };
}
