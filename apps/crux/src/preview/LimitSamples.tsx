"use client";

import { InEnglish } from "@/components/ask/InEnglish";
import { LimitPanel } from "@/components/ask/LimitPanel";

/** The daily limit screen, which is otherwise only seen after the last free question. */
export function LimitSamples() {
  return (
    <InEnglish>
      <LimitPanel limited="visitor" why={null} today={null} questions={["why", "on_time", "missing", "ask_builder"]} projectName={null} onQuestion={() => {}} pack={null} />
    </InEnglish>
  );
}
