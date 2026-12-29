import CountVisit from "@/components/site/CountVisit";
import type { Metadata } from "next";
import Link from "next/link";
import { Mail, ShieldQuestion, Wrench } from "lucide-react";
import FooterCTA from "@/components/landing/FooterCTA";
import FeedbackSection from "@/components/free-grade/FeedbackSection";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = { title: "Contact", description: "Contact CRUX for product support, privacy questions, feedback or a grade correction.", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  return (
    <>
      <CountVisit />
      <main className="flex-1">
        <div className="crux-container py-12 md:py-20">
          <Link href="/" className="inline-flex min-h-11 items-center text-[22px] font-bold tracking-[-0.03em]">CRUX</Link>
          <div className="mt-10 max-w-2xl"><p className="t-eyebrow text-crux-green-dark">Contact CRUX</p><h1 className="t-h2 mt-4">A real person can read your message.</h1><p className="t-lead mt-5 text-crux-text-secondary">Choose the route that fits. Email links open your own email app; this page does not silently store your message.</p></div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <section className="surface-card p-6"><Mail aria-hidden className="text-crux-green-dark" /><h2 className="t-h3 mt-4">Product and account support</h2><p className="mt-3 text-[14px] leading-relaxed text-crux-text-secondary">Search, sign-in, chat, saved projects, waitlist or a technical problem.</p><a href={`mailto:${LEGAL.supportEmail}?subject=CRUX%20support`} className="btn-crux btn-crux--outline mt-5 min-h-11 break-all px-4">{LEGAL.supportEmail}</a></section>
            <section className="surface-card p-6"><Wrench aria-hidden className="text-crux-green-dark" /><h2 className="t-h3 mt-4">Something looks wrong</h2><p className="mt-3 text-[14px] leading-relaxed text-crux-text-secondary">For a project record or grade, use the correction process so the issue reaches the right review.</p><Link href="/dispute" className="btn-crux btn-crux--outline mt-5 min-h-11 px-4">Dispute a grade</Link></section>
            <section className="surface-card p-6"><ShieldQuestion aria-hidden className="text-crux-green-dark" /><h2 className="t-h3 mt-4">Privacy and grievances</h2><p className="mt-3 text-[14px] leading-relaxed text-crux-text-secondary">Access, correct or erase your personal data, withdraw consent, or raise a privacy concern.</p><a href={`mailto:${LEGAL.grievanceEmail}?subject=CRUX%20privacy`} className="btn-crux btn-crux--outline mt-5 min-h-11 break-all px-4">{LEGAL.grievanceEmail}</a></section>
          </div>
        </div>
        <FeedbackSection page="/contact" />
      </main>
      <FooterCTA />
    </>
  );
}
