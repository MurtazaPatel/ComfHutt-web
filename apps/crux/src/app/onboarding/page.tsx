import { redirect } from "next/navigation";
import { ASK_CHAT_ENABLED, CHAT_HOME } from "@/config/ask";
import FirstQuestions from "./FirstQuestions";

/** The chat asks its own five questions, there, after the first sign-in. These three belong to the old dashboard. */
export default function OnboardingPage() {
  if (ASK_CHAT_ENABLED) redirect(CHAT_HOME);
  return <FirstQuestions />;
}
