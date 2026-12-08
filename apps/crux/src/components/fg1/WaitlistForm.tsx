"use client";

import { Check, MapPin } from "lucide-react";
import { useId, useState } from "react";
import type { FormEvent } from "react";
import { fieldClassName, formatNumber } from "./format";

export interface WaitlistSubmission {
  city: string;
  email: string;
  consent: true;
}

export interface CityVote {
  city: string;
  votes: number;
}

export interface WaitlistFormProps {
  onSubmit: (submission: WaitlistSubmission) => Promise<void>;
  onVote?: (city: string) => void;
  leaderboard?: CityVote[];
  className?: string;
}

export function WaitlistForm({ onSubmit, onVote, leaderboard, className = "" }: WaitlistFormProps) {
  const id = useId();
  const [city, setCity] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [savedCity, setSavedCity] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const trimmedCity = city.trim();
    const trimmedEmail = email.trim();
    if (!trimmedCity) {
      setError("Enter the city you want CRUX to cover.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!consent) {
      setError("Please consent to private email storage so we can save your vote.");
      return;
    }

    setPending(true);
    try {
      await onSubmit({ city: trimmedCity, email: trimmedEmail, consent: true });
      setSavedCity(trimmedCity);
      onVote?.(trimmedCity);
    } catch {
      setError("We couldn’t save your city vote. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const sortedLeaderboard = leaderboard
    ? [...leaderboard].sort((a, b) => b.votes - a.votes || a.city.localeCompare(b.city))
    : null;

  return (
    <div className={className}>
      {savedCity ? (
        <div className="rounded-[var(--radius-card)] bg-crux-green-tint p-5" role="status">
          <p className="flex items-start gap-3 text-sm font-medium leading-6 text-crux-green-deep">
            <Check className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
            Thanks — your vote for {savedCity} is saved.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <label className="t-eyebrow block text-crux-text-secondary" htmlFor={`${id}-city`}>
            Your city
          </label>
          <input
            id={`${id}-city`}
            className={`${fieldClassName} mt-2`}
            type="text"
            autoComplete="address-level2"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="For example, Pune"
            disabled={pending}
            required
          />
          <label className="t-eyebrow mt-4 block text-crux-text-secondary" htmlFor={`${id}-email`}>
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
            <span>I consent to CRUX storing my email privately for this city’s waitlist. It won’t be shared or exported.</span>
          </label>
          {error && (
            <p className="mt-3 text-sm text-crux-danger-dark" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn-crux btn-crux--block mt-4" disabled={pending}>
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {pending ? "Saving your vote…" : "Grade my city"}
          </button>
        </form>
      )}

      {sortedLeaderboard && sortedLeaderboard.length > 0 && (
        <section className="mt-6" aria-labelledby={`${id}-leaderboard`}>
          <h3 id={`${id}-leaderboard`} className="text-sm font-semibold text-crux-text-primary">
            Cities people want next
          </h3>
          <ol className="mt-3 divide-y divide-crux-border border-y border-crux-border">
            {sortedLeaderboard.map((entry, index) => (
              <li key={entry.city} className="flex min-h-11 items-center gap-3 py-2 text-sm">
                <span className="t-num w-6 text-crux-text-muted">{index + 1}</span>
                <span className="min-w-0 flex-1 text-crux-text-primary">{entry.city}</span>
                <span className="t-num text-crux-text-secondary">{formatNumber(entry.votes)} votes</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

export default WaitlistForm;
