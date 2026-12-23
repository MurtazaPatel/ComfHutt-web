"use client";

import { Check, CircleHelp, MessageSquareText, Send, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { fieldClassName } from "./format";

export type FeedbackReaction = "useful" | "confusing" | "wrong";

export interface FeedbackSubmission {
  page: string;
  project_id?: string;
  reaction: FeedbackReaction;
  text?: string;
  email?: string;
  consent?: true;
}

export interface FeedbackSheetProps {
  page: string;
  projectId?: string;
  isGrading?: boolean;
  onSubmit: (submission: FeedbackSubmission) => Promise<void>;
  onOpen?: () => void;
  onSent?: (reaction: FeedbackReaction) => void;
  onClose?: () => void;
  className?: string;
  /** Where the trigger sits. Defaults to the floating corner button. */
  triggerWrapperClassName?: string;
}

const reactions: { value: FeedbackReaction; label: string; icon: typeof ThumbsUp }[] = [
  { value: "useful", label: "Useful", icon: ThumbsUp },
  { value: "confusing", label: "Confusing", icon: CircleHelp },
  { value: "wrong", label: "Looks wrong", icon: ThumbsDown },
];

export function FeedbackSheet({
  page,
  projectId,
  isGrading = false,
  onSubmit,
  onOpen,
  onSent,
  onClose,
  className = "",
  triggerWrapperClassName = "pointer-events-none fixed bottom-4 right-4 z-40",
}: FeedbackSheetProps) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const firstReactionRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [reaction, setReaction] = useState<FeedbackReaction | null>(null);
  const [text, setText] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const close = useCallback(() => {
    setOpen(false);
    onClose?.();
  }, [onClose]);

  const sheetOpen = open && !isGrading;

  useEffect(() => {
    if (!sheetOpen) return;
    const returnFocus = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstReactionRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !sheetRef.current) return;
      const focusable = Array.from(
        sheetRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      returnFocus?.focus();
    };
  }, [sheetOpen, close]);

  if (isGrading) return null;

  const openSheet = () => {
    setSubmitted(false);
    setError("");
    setOpen(true);
    onOpen?.();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!reaction) {
      setError("Choose a reaction first.");
      return;
    }
    const trimmedEmail = email.trim();
    if (trimmedEmail && !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError("Enter a valid email address or leave the email field empty.");
      return;
    }
    if (trimmedEmail && !consent) {
      setError("Please consent to private email storage, or remove your email.");
      return;
    }

    setPending(true);
    try {
      await onSubmit({
        page,
        ...(projectId ? { project_id: projectId } : {}),
        reaction,
        ...(text.trim() ? { text: text.trim() } : {}),
        ...(trimmedEmail ? { email: trimmedEmail, consent: true } : {}),
      });
      setSubmitted(true);
      onSent?.(reaction);
    } catch {
      setError("We couldn’t send your feedback. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <div className={triggerWrapperClassName}>
        <button
          ref={triggerRef}
          type="button"
          className={`btn-crux btn-crux--outline pointer-events-auto min-h-11 min-w-11 px-3 shadow-[var(--shadow-premium-lg)] ${className}`}
          aria-haspopup="dialog"
          aria-expanded={sheetOpen}
          aria-controls={`${id}-sheet`}
          onClick={openSheet}
        >
          <MessageSquareText className="h-5 w-5" aria-hidden="true" /><span className="sr-only sm:not-sr-only">Feedback</span>
        </button>
      </div>

      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-crux-ink/20 sm:justify-end"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div
            ref={sheetRef}
            id={`${id}-sheet`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-title`}
            className="surface-panel max-h-[90dvh] w-full overflow-y-auto rounded-b-none border-b-0 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-w-lg sm:p-7 sm:pb-[max(1.75rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="t-eyebrow text-crux-text-secondary">Private feedback</p>
                <h2 id={`${id}-title`} className="mt-2 text-xl font-semibold text-crux-text-primary">
                  {submitted ? "Thank you" : "How was this CRUX Preview?"}
                </h2>
              </div>
              <button
                type="button"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-crux-text-secondary"
                aria-label="Close feedback"
                onClick={close}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {submitted ? (
              <div className="mt-6" role="status">
                <p className="flex items-start gap-3 text-sm leading-6 text-crux-green-deep">
                  <Check className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  Your feedback is saved. It helps the founders review this preview.
                </p>
                <button type="button" className="btn-crux btn-crux--block mt-6" onClick={close}>
                  Done
                </button>
              </div>
            ) : (
              <form className="mt-5" onSubmit={submit} noValidate>
                <fieldset>
                  <legend className="text-sm font-medium text-crux-text-primary">Choose one reaction</legend>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {reactions.map((item, index) => {
                      const Icon = item.icon;
                      return (
                        <button
                          ref={index === 0 ? firstReactionRef : undefined}
                          key={item.value}
                          type="button"
                          className={`flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-[var(--radius-control)] border px-2 py-3 text-xs font-medium ${
                            reaction === item.value
                              ? "border-crux-green-mid bg-crux-green-tint text-crux-green-deep"
                              : "border-crux-border text-crux-text-secondary"
                          }`}
                          aria-pressed={reaction === item.value}
                          onClick={() => setReaction(item.value)}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="mt-5 flex items-end justify-between gap-3">
                  <label className="t-eyebrow text-crux-text-secondary" htmlFor={`${id}-text`}>
                    Add detail (optional)
                  </label>
                  <span id={`${id}-count`} className="t-num text-xs text-crux-text-secondary">
                    {text.length}/500
                  </span>
                </div>
                <textarea
                  id={`${id}-text`}
                  className={`${fieldClassName} mt-2 min-h-24 resize-y`}
                  value={text}
                  maxLength={500}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="What should we look at?"
                  aria-describedby={`${id}-count`}
                  disabled={pending}
                />

                <label className="t-eyebrow mt-4 block text-crux-text-secondary" htmlFor={`${id}-email`}>
                  Email (optional)
                </label>
                <input
                  id={`${id}-email`}
                  className={`${fieldClassName} mt-2`}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  aria-describedby={email ? `${id}-consent` : undefined}
                  disabled={pending}
                />
                {email && (
                  <label
                    id={`${id}-consent`}
                    className="mt-3 flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6 text-crux-text-secondary"
                  >
                    <input
                      type="checkbox"
                      className="mt-1 h-5 w-5 shrink-0 accent-crux-green"
                      checked={consent}
                      onChange={(event) => setConsent(event.target.checked)}
                      disabled={pending}
                      required
                    />
                    <span>I consent to CRUX storing this email privately with my feedback. It won’t be shared or exported.</span>
                  </label>
                )}

                {error && (
                  <p className="mt-3 text-sm text-crux-danger-dark" role="alert">
                    {error}
                  </p>
                )}
                <button type="submit" className="btn-crux btn-crux--block mt-5" disabled={pending || !reaction}>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {pending ? "Sending feedback…" : "Send feedback"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default FeedbackSheet;
