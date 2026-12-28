import type { Metadata } from "next";
import { InEnglish } from "@/components/ask/InEnglish";
import HomeExperience from "@/components/free-grade/HomeExperience";
import HeroSection from "@/components/landing/HeroSection";
import BeforeAfterToken from "@/components/landing/BeforeAfterToken";
import ExampleReport from "@/components/landing/ExampleReport";
import BuyerQuestions from "@/components/landing/BuyerQuestions";
import HowItWorks from "@/components/landing/HowItWorks";
import CheckMessage from "@/components/landing/CheckMessage";
import SevenChecks from "@/components/landing/SevenChecks";
import FeedbackSection from "@/components/free-grade/FeedbackSection";
import PricingSection from "@/components/landing/PricingSection";
import FooterCTA from "@/components/landing/FooterCTA";
import { ASK_CHAT_ENABLED, ASK_TYPED_ENABLED } from "@/config/ask";

/** Static shell; the public index and grades load once from CDN in the browser. */
export const revalidate = 3600;

const LANDING_DESCRIPTION =
  "Check a RERA-registered project in Ahmedabad before you pay the token. CRUX by ComfHutt runs seven checks on public records and shows each source. Free, no sign-in.";

export const metadata: Metadata = ASK_CHAT_ENABLED
  ? {
      description: LANDING_DESCRIPTION,
      alternates: { canonical: "/" },
      openGraph: { type: "website", url: "/", siteName: "CRUX by ComfHutt", title: "The CRUX of any property, in minutes", description: LANDING_DESCRIPTION, locale: "en_IN" },
      twitter: { card: "summary_large_image", title: "The CRUX of any property, in minutes", description: LANDING_DESCRIPTION },
    }
  : { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <main className="flex-1">
        <InEnglish>{ASK_CHAT_ENABLED ? <HeroSection /> : <HomeExperience />}</InEnglish>
        {ASK_CHAT_ENABLED && (
          <>
            <BeforeAfterToken />
            <ExampleReport />
            <BuyerQuestions />
          </>
        )}
        <HowItWorks />
        {/* With the chat, the example report above already shows the seven checks. The button here needs typed questions. */}
        {ASK_CHAT_ENABLED ? ASK_TYPED_ENABLED && <CheckMessage /> : <SevenChecks />}
        <FeedbackSection />
        <PricingSection />
      </main>
      <FooterCTA />
    </>
  );
}
