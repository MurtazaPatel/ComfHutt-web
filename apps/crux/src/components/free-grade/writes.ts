import { publicApi } from "@/lib/fg1/api";
import type { FeedbackSubmission, NotifySubmission, WaitlistSubmission } from "@/components/fg1";

export async function submitWaitlist(input: WaitlistSubmission) {
  await publicApi.postWaitlist(input);
}

export async function submitNotify(input: NotifySubmission) {
  if (input.project_id) {
    await publicApi.postNotify({ project_id: input.project_id, email: input.email, consent: input.consent });
  } else {
    await publicApi.postNotify({ query: input.query || "Project availability", email: input.email, consent: input.consent });
  }
}

export async function submitFeedback(input: FeedbackSubmission) {
  await publicApi.postFeedback({
    page: input.page.split(/[?#]/)[0] || "/",
    project_id: input.project_id,
    reaction: input.reaction,
    text: input.text,
    email: input.email,
    consent: input.consent,
  });
}
