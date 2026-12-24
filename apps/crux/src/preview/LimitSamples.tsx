"use client";

import { LimitPanel } from "@/components/ask/LimitPanel";

/** Both forms of the daily limit screen. The price in the second one is invented; no price is set anywhere. */
const SAMPLE_PACK = { questions: 20, priceInr: 99, href: "/preview-map", sample: true };

export function LimitSamples() {
  return (
    <div className="mt-4 grid gap-8 lg:grid-cols-2">
      {[{ title: "As it is now: no price set", pack: null }, { title: "With a pack: sample price only", pack: SAMPLE_PACK }].map(({ title, pack }) => (
        <div key={title}>
          <h3 className="mb-3 text-[15px] font-semibold text-crux-text-primary">{title}</h3>
          <LimitPanel questions={["why", "on_time", "missing", "ask_builder"]} projectName={null} onQuestion={() => {}} pack={pack} />
        </div>
      ))}
    </div>
  );
}
