"use client";

import { useState, type FormEvent } from "react";
import { Check, Send } from "lucide-react";
import { trackEvent } from "@/lib/fg1/analytics";
import { submitFeedback } from "./writes";

const REACTIONS = [{ value: "useful", label: "👍 Useful" }, { value: "confusing", label: "🤔 Confusing" }, { value: "wrong", label: "👎 Looks wrong" }] as const;

export default function FeedbackSection({ page = "/" }: { page?: string }) {
  const [reaction, setReaction] = useState<"useful" | "confusing" | "wrong" | null>(null);
  const [text, setText] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!reaction) return setError("Choose a reaction first.");
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email or leave it empty.");
    if (email && !consent) return setError("Please consent to email storage, or remove your email.");
    setPending(true);
    try {
      await submitFeedback({ page, reaction, text: text.trim() || undefined, email: email.trim() || undefined, consent: email ? true : undefined });
      setSent(true);
      trackEvent("feedback_sent");
    } catch { setError("We couldn’t save that. Please try again."); }
    finally { setPending(false); }
  }

  return (
    <section id="feedback" className="crux-frame bg-white py-16" aria-labelledby="feedback-title">
      <div className="crux-container">
        <div className="surface-card mx-auto max-w-3xl p-6 md:p-8">
          {sent ? (
            <div className="py-6 text-center" role="status"><Check className="mx-auto text-crux-green-dark" size={30} aria-hidden /><h2 className="t-h3 mt-4">Thank you. Your feedback is saved.</h2><p className="mt-3 text-[14px] text-crux-text-secondary">The founders review “looks wrong” items daily. Feedback never changes a grade automatically.</p></div>
          ) : (
            <>
              <p className="t-eyebrow text-crux-green-dark">Private feedback</p>
              <h2 id="feedback-title" className="t-h2 mt-4">Help make the Free Grade useful.</h2>
              <p className="mt-3 text-[14px] leading-relaxed text-crux-text-secondary">Ten seconds is enough. Your email is optional and never displayed, exported or added to a marketing list.</p>
              <form className="mt-6" onSubmit={submit} noValidate>
                <div className="grid grid-cols-3 gap-2" aria-label="Your reaction">
                  {REACTIONS.map((item) => <button key={item.value} type="button" aria-pressed={reaction === item.value} onClick={() => setReaction(item.value)} className={`min-h-11 rounded-[var(--radius-control)] border px-2 py-3 text-[13px] font-medium ${reaction === item.value ? "border-crux-green-mid bg-crux-green-tint text-crux-green-deep" : "border-crux-border text-crux-text-secondary"}`}>{item.label}</button>)}
                </div>
                <label htmlFor={`feedback-text-${page}`} className="t-eyebrow mt-5 block text-crux-text-secondary">What should we look at? (optional)</label>
                <textarea id={`feedback-text-${page}`} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} className="mt-2 min-h-24 w-full rounded-[var(--radius-control)] border border-crux-border bg-white p-3 text-[16px] outline-none focus:border-crux-green-mid" placeholder="Tell us in a few words" />
                <label htmlFor={`feedback-email-${page}`} className="t-eyebrow mt-4 block text-crux-text-secondary">Email (optional)</label>
                <input id={`feedback-email-${page}`} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--radius-control)] border border-crux-border bg-white px-3 text-[16px] outline-none focus:border-crux-green-mid" placeholder="you@example.com" />
                {email && <label className="mt-3 flex min-h-11 items-start gap-3 text-[13px] leading-relaxed text-crux-text-secondary"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-crux-green" />I consent to CRUX storing this email privately with my feedback.</label>}
                {error && <p role="alert" className="mt-3 text-[14px] text-crux-danger-dark">{error}</p>}
                <button type="submit" disabled={pending} className="btn-crux btn-crux--block mt-5 min-h-12"><Send size={17} aria-hidden />{pending ? "Saving…" : "Send feedback"}</button>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
