import type { Metadata } from "next";
import LegalDocument from "@/components/legal/LegalDocument";
import { termsDoc } from "@/content/legal/terms";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "The terms on which ComfHutt Technologies Private Limited provides CRUX: who may use it, what a subscription includes, how to cancel, and the limits of what a CRUX Grade is.",
  alternates: { canonical: "/terms" },
  robots: { index: true, follow: true },
};

export default function TermsPage() {
  return <LegalDocument doc={termsDoc()} path="/terms" />;
}
