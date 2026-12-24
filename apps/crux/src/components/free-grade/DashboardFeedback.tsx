"use client";

import { usePathname } from "next/navigation";
import { InEnglish } from "@/components/ask/InEnglish";
import { FeedbackSheet } from "@/components/fg1";
import { trackEvent } from "@/lib/fg1/analytics";
import { submitFeedback } from "./writes";

export default function DashboardFeedback() {
  const pathname = usePathname() || "/dashboard";
  const projectId = /^\/p\/(\d{1,10})(?:\/|$)/.exec(pathname)?.[1];
  return (
    <InEnglish>
      <FeedbackSheet
        page={pathname}
        projectId={projectId}
        onSubmit={submitFeedback}
        onOpen={() => trackEvent("feedback_opened", { project_id: projectId })}
        onSent={() => trackEvent("feedback_sent", { project_id: projectId })}
      />
    </InEnglish>
  );
}
