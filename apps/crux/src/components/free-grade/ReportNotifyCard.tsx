"use client";

import { InEnglish } from "@/components/ask/InEnglish";
import { NotifyForm } from "@/components/fg1";
import { trackEvent } from "@/lib/fg1/analytics";
import { submitNotify } from "./writes";

export default function ReportNotifyCard() {
  return (
    <div id="report-notify" className="surface-card mx-auto mt-6 max-w-3xl scroll-mt-24 p-6 md:p-7">
      <p className="t-eyebrow text-crux-text-muted">Detailed reports · Coming soon</p>
      <h3 className="t-h3 mt-3">One notification when the reports launch</h3>
      <p className="mt-3 text-[14px] leading-relaxed text-crux-text-secondary">Choose either report later. No payment today, and no marketing list.</p>
      <InEnglish><NotifyForm className="mt-5" query="Detailed and valuer-reviewed property reports" onSubmit={submitNotify} onNotify={() => trackEvent("notify_signup")} /></InEnglish>
    </div>
  );
}
