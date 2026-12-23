"use client";

import { useSignUp } from "@clerk/nextjs/legacy";
import { useAuth } from "@clerk/nextjs";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Loader2, ArrowLeft } from "lucide-react";
import FormInput from "@/components/auth/FormInput";
import SocialAuth from "@/components/auth/SocialAuth";
import AuthDivider from "@/components/auth/AuthDivider";
import { GOOGLE_SIGN_IN_ENABLED } from "@/config/auth";
import AuthErrorBanner from "@/components/auth/AuthErrorBanner";
import Link from "next/link";
import { DEFAULT_RETURN, returnPathFrom, withReturn } from "@/lib/auth/return-path";
import { useAuthReturn } from "@/components/auth/useAuthReturn";

type Screen = "form" | "verify-email";

export default function SignUpForm() {
  const { isLoaded, signUp, setActive } = useSignUp();
  const { isSignedIn } = useAuth();
  const reduceMotion = useReducedMotion();
  const { returnTo, reason } = useAuthReturn();

  const [screen, setScreen] = useState<Screen>("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [banner, setBanner] = useState<{
    message: string;
    variant: "error" | "success";
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      window.location.href = returnPathFrom(window.location.search) ?? DEFAULT_RETURN;
    }
  }, [isLoaded, isSignedIn]);

  const calculateStrength = (pwd: string) => {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
  };

  type SignUpResource = Awaited<ReturnType<NonNullable<typeof signUp>["create"]>>;

  // Drives a sign-up attempt to a real conclusion instead of blindly navigating
  // to /dashboard (which, when the sign-up isn't actually complete, was bounced
  // straight back to /signin by the auth middleware and left no user in Clerk).
  const completeSignUp = async (attempt: SignUpResource): Promise<void> => {
    let current = attempt;

    // If the Clerk instance requires a username, satisfy it automatically. CRUX
    // identifies users by email, so a derived username is invisible to them — but
    // without it the sign-up can never reach "complete". Only fires when Clerk
    // explicitly asks for it, so it's a no-op on instances that don't use usernames.
    if (
      current.status !== "complete" &&
      current.missingFields?.includes("username")
    ) {
      const base =
        email.trim().split("@")[0].replace(/[^a-zA-Z0-9_]/g, "").slice(0, 20) ||
        "crux";
      const username = `${base}_${Math.random().toString(36).slice(2, 7)}`;
      current = await current.update({ username });
    }

    if (current.status === "complete") {
      const sessionId = current.createdSessionId;
      if (sessionId && setActive) {
        await setActive({ session: sessionId });
      }
      // Full page navigation ensures the session cookie is written before the
      // middleware runs on /dashboard.
      window.location.href = returnPathFrom(window.location.search) ?? DEFAULT_RETURN;
      return;
    }

    // Still not complete — surface exactly what Clerk is waiting on rather than
    // silently redirecting into a protected route the user isn't allowed into yet.
    const pending = [
      ...(current.missingFields ?? []),
      ...(current.unverifiedFields ?? []),
    ].filter((field) => field !== "email_address");

    setBanner({
      message: pending.length
        ? `Almost there — your account still needs: ${pending.join(
            ", "
          )}. ${GOOGLE_SIGN_IN_ENABLED ? "Try “Continue with Google”, or contact support." : "Please contact support."}`
        : `We couldn't finish creating your account (status: ${
            current.status ?? "unknown"
          }). Please try again${GOOGLE_SIGN_IN_ENABLED ? " or use “Continue with Google”" : ""}.`,
      variant: "error",
    });
  };

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--color-crux-green)]" />
      </div>
    );
  }

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);

    if (!name.trim() || !email.trim() || !password) {
      setBanner({ message: "Please fill in all fields.", variant: "error" });
      return;
    }

    if (password.length < 8) {
      setBanner({
        message: "Password must be at least 8 characters.",
        variant: "error",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await signUp.create({
        emailAddress: email.trim(),
        password,
        firstName: name.trim().split(" ")[0],
        lastName: name.trim().split(" ").slice(1).join(" ") || undefined,
      });

      if (result.status === "complete") {
        // Rare, but possible if the instance doesn't require email verification.
        await completeSignUp(result);
      } else {
        await handleEmailVerification();
      }
    } catch (err: unknown) {
      const error = err as { errors?: { message: string }[] };
      const msg =
        error?.errors?.[0]?.message ||
        "Something went wrong. Please try again.";
      setBanner({ message: msg, variant: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailVerification = async () => {
    try {
      await signUp.prepareEmailAddressVerification({
        strategy: "email_code",
      });
      setScreen("verify-email");
      setBanner({
        message: `We sent a 6-digit code to ${email}. Enter it below.`,
        variant: "success",
      });
    } catch (err: unknown) {
      const error = err as { errors?: { message: string }[] };
      setBanner({
        message:
          error?.errors?.[0]?.message ||
          "Failed to send verification code. Try again.",
        variant: "error",
      });
    }
    setIsSubmitting(false);
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);

    if (code.length < 6) {
      setBanner({
        message: "Please enter the 6-digit code.",
        variant: "error",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const attempt = await signUp.attemptEmailAddressVerification({
        code: code.trim(),
      });
      await completeSignUp(attempt);
    } catch (err: unknown) {
      const error = err as { errors?: { message: string }[] };
      setBanner({
        message:
          error?.errors?.[0]?.message || "Invalid code. Please try again.",
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    setBanner(null);
    try {
      await signUp.prepareEmailAddressVerification({
        strategy: "email_code",
      });
      setBanner({ message: "A new code has been sent.", variant: "success" });
    } catch (err: unknown) {
      const error = err as { errors?: { message: string }[] };
      setBanner({
        message: error?.errors?.[0]?.message || "Failed to resend code.",
        variant: "error",
      });
    }
  };

  if (screen === "verify-email") {
    return (
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[400px] mx-auto"
      >
        <button
          type="button"
          onClick={() => setScreen("form")}
          className="flex items-center gap-1.5 min-h-11 -ml-1 px-1 text-[14px] text-[var(--color-crux-text-secondary)] hover:text-[var(--color-crux-text-primary)] transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="mb-8">
          <h1 className="text-[28px] md:text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-[var(--color-crux-text-primary)]">
            Check your email
          </h1>
          <p className="text-[15px] leading-[1.55] text-[var(--color-crux-text-secondary)] mt-2.5 break-words">
            We sent a 6-digit verification code to{" "}
            <span className="font-medium text-[var(--color-crux-text-primary)]">{email}</span>
          </p>
        </div>

        <form onSubmit={handleVerifyCode} className="space-y-5">
          <FormInput
            id="code"
            label="Verification code"
            type="text"
            placeholder="123456"
            maxLength={6}
            value={code}
            onChange={(e) =>
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            disabled={isSubmitting}
            autoFocus
          />

          {banner && (
            <AuthErrorBanner
              message={banner.message}
              variant={banner.variant}
            />
          )}

          <button
            type="submit"
            disabled={isSubmitting || code.length < 6}
            className="btn-crux btn-crux--block min-h-12 text-[15px]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Verifying…
              </>
            ) : (
              "Verify email"
            )}
          </button>
        </form>

        <button
          type="button"
          onClick={handleResendCode}
          className="w-full mt-3 min-h-11 text-[14px] text-[var(--color-crux-text-secondary)] hover:text-[var(--color-crux-green-dark)] transition-colors text-center"
        >
          Didn&apos;t receive a code? Resend
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[400px] mx-auto"
    >
      <div className="mb-8">
        <h1 className="text-[28px] md:text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-[var(--color-crux-text-primary)]">
          Create your account
        </h1>
        <p className="text-[15px] leading-[1.55] text-[var(--color-crux-text-secondary)] mt-2.5 break-words">
          {reason
            ? `${reason.replace("Sign in", "Create an account")}. You’ll come straight back.`
            : "Unlimited grades, free — no card, no builder pays for a rating"}
        </p>
      </div>

      <form onSubmit={handleCreateAccount} className="space-y-5">
        <FormInput
          id="name"
          label="Full name"
          type="text"
          icon="user"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={isSubmitting}
          autoComplete="name"
          autoFocus
        />

        <FormInput
          id="email"
          label="Email"
          type="email"
          icon="mail"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isSubmitting}
          autoComplete="email"
        />

        <div>
          <FormInput
            id="password"
            label="Password"
            type="password"
            icon="lock"
            placeholder="Min. 8 characters"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setPasswordStrength(calculateStrength(e.target.value));
            }}
            disabled={isSubmitting}
            autoComplete="new-password"
          />

          {password.length > 0 && (
            <div className="flex gap-1 mt-2" aria-hidden="true">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="flex-1 h-[3px] rounded-full transition-colors duration-200"
                  style={{
                    background:
                      i <= passwordStrength ? "var(--color-crux-green)" : "var(--color-crux-border)",
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {banner && (
          <AuthErrorBanner message={banner.message} variant={banner.variant} />
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-crux btn-crux--block min-h-12 text-[15px]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Creating account…
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>

      {/* Google sign-in is off by default — see config/auth.ts (D7). */}
      {GOOGLE_SIGN_IN_ENABLED && (
        <>
          <AuthDivider />
          <SocialAuth />
        </>
      )}

      <p className="text-center text-[14px] text-[var(--color-crux-text-secondary)] mt-6">
        Already have an account?{" "}
        <Link
          href={withReturn("/signin", returnTo)}
          className="text-[var(--color-crux-green-dark)] font-medium underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </motion.div>
  );
}
