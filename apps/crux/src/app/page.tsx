import HomeExperience from "@/components/free-grade/HomeExperience";
import HowItWorks from "@/components/landing/HowItWorks";
import SevenChecks from "@/components/landing/SevenChecks";
import FeedbackSection from "@/components/free-grade/FeedbackSection";
import PricingSection from "@/components/landing/PricingSection";
import FooterCTA from "@/components/landing/FooterCTA";
import AskChat from "@/components/ask/AskChat";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";

/** Static shell; the public index and grades load once from CDN in the browser. */
export const revalidate = 3600;

export default function Home() {
  if (ASK_CHAT_ENABLED) {
    return (
      <AskChat typedQuestions={ASK_TYPED_ENABLED}>
        <HowItWorks />
        <SevenChecks />
        <FeedbackSection />
        <PricingSection />
        <FooterCTA />
      </AskChat>
    );
  }
  return (
    <>
      <main className="flex-1">
        <HomeExperience />
        <HowItWorks />
        <SevenChecks />
        <FeedbackSection />
        <PricingSection />
      </main>
      <FooterCTA />
    </>
  );
}
