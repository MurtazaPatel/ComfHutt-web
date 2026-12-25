"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { visitsOf, type Seen } from "@/components/home/useComeBack";
import { changesSince } from "@/lib/ask/last-visit";
import type { Turn } from "./useAskThread";
import type { useKept } from "./useKept";

type Kept = ReturnType<typeof useKept>;

interface SinceInput {
  turns: Turn[];
  viewer: Kept["viewer"];
  accountId: Kept["accountId"];
  /** Someone signed out: the component clears what it holds. */
  onSignedOut: () => void;
}

/** Remembers what was opened, and says what changed on it since this person last had it on screen. */
export function useSince({ turns, viewer, accountId, onSignedOut }: SinceInput) {
  /** What is different on an opened project since this person last had it on screen here. */
  const [since, setSince] = useState<(Seen & { owner: string | null }) | null>(null);
  const remembered = useRef(new Map<string, string>());

  const person = useRef<string | null>(null);
  const clearPerson = useEffectEvent(() => {
    onSignedOut();
    remembered.current.clear();
    setSince(null);
  });
  // The last visit is read before this one takes its place, or nothing would ever look changed.
  useEffect(() => {
    // Someone signed out, here or in another tab. What they talked about leaves with them, and is not noted as the next person's.
    if (person.current && viewer !== "checking" && person.current !== accountId) {
      person.current = accountId;
      clearPerson();
      return;
    }
    if (accountId) person.current = accountId;
    const visits = visitsOf(viewer, accountId);
    if (!visits) return;
    for (const { reply } of turns) {
      if (reply.type !== "project" || !reply.payload || (reply.stage !== "graded" && reply.stage !== "not_graded")) continue;
      const payload = reply.payload;
      const key = `${accountId ?? ""}:${reply.projectId}`;
      if (remembered.current.get(key) === payload.methodology.grade_id) continue;
      remembered.current.set(key, payload.methodology.grade_id);
      const before = visits.get().find(({ id }) => id === payload.project.project_id);
      visits.remember(payload);
      const changes = before ? changesSince(before, payload) : [];
      if (before && changes.length > 0) void Promise.resolve().then(() => setSince({ before, payload, changes, owner: accountId }));
    }
  }, [turns, viewer, accountId]);

  return [since, setSince] as const;
}
