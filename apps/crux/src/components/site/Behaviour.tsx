"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { readChoice, setChoice, watchChoice } from "@/lib/behaviour/choice";
import { isTeam } from "@/lib/team";
import { pageChanged, startWatching, stopWatching } from "@/lib/behaviour/tool";

const useChoice = () => useSyncExternalStore(watchChoice, readChoice, () => "unknown" as const);

/** Shows nothing. Runs the behaviour tool unless this visitor switched it off; which pages it may see is decided in rules.ts. */
export default function Behaviour() {
  const path = usePathname(), choice = useChoice();
  useEffect(() => {
    if (choice === "yes" && !isTeam()) void startWatching().catch(() => {}); // Blocked or no connection: then nothing is seen, and nothing breaks.
    // Until the browser is asked the answer is not known. Stopping then would forget the number of an earlier page.
    else if (choice === "no" || isTeam()) stopWatching();
  }, [choice]);
  useEffect(() => { pageChanged(path); }, [path]);
  return null;
}

/** The way out the privacy page names. */
export function BehaviourLink({ className }: { className?: string }) {
  const off = useChoice() === "no";
  return <button type="button" className={className} onClick={() => setChoice(off ? "yes" : "no")}>{off ? "Turn on usage tracking" : "Turn off usage tracking"}</button>;
}
