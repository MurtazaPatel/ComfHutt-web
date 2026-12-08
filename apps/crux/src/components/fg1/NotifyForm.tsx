"use client";

import { Bell, Check } from "lucide-react";
import { useId, useState } from "react";
import type { FormEvent } from "react";
import { fieldClassName } from "./format";

export interface NotifySubmission {
  email: string;
  consent: true;
  project_id?: string;
  query?: string;
}

export type NotifySubmit = (submission: NotifySubmission) => Promise<void>;

export interface NotifyFormProps {
  onSubmit: NotifySubmit;
  projectId?: string;
  query?: string;
  onNotify?: (projectId?: string) => void;
  className?: string;
}

export function NotifyForm({
  onSubmit,
  projectId,
  query,
  onNotify,
  className = "",
}: NotifyFormProps) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const trimmedEmail = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!consent) {
      setError("Please consent to private email storage so we can save your request.");
      return;
    }

    setPending(true);
    try {
      await onSubmit({
        email: trimmedEmail,
        consent: true,
        ...(projectId ? { project_id: projectId } : {}),
        ...(query ? { query } : {}),
      });
      setSaved(true);
      onNotify?.(projectId);
    } catch {
      setError("We couldn’t save your request. Please try again.");
    } finally {
      setPending(false);
    }
  };

  if (saved) {
    return (
      <div className={`rounded-[var(--radius-card)] bg-crux-green-tint p-5 ${className}`} role="status">
        <p className="flex items-start gap-3 text-sm font-medium leading-6 text-crux-green-deep">
          <Check className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
          Thanks — your notify request is saved.
        </p>
      </div>
    );
  }

  return (
    <form className={className} onSubmit={submit} noValidate>
      <label className="t-eyebrow block text-crux-text-secondary" htmlFor={`${id}-email`}>
        Email address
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
        disabled={pending}
        aria-describedby={`${id}-consent`}
        required
      />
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
        <span>I consent to CRUX storing my email privately for this notify request. It won’t be shared or exported.</span>
      </label>
      {error && (
        <p className="mt-3 text-sm text-crux-danger-dark" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn-crux btn-crux--block mt-4" disabled={pending}>
        <Bell className="h-4 w-4" aria-hidden="true" />
        {pending ? "Saving request…" : "Save notify request"}
      </button>
    </form>
  );
}

export default NotifyForm;
