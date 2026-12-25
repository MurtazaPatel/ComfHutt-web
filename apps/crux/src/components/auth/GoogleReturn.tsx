"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AuthenticateWithRedirectCallback, useClerk } from "@clerk/nextjs";
import { useSignUp } from "@clerk/nextjs/legacy";
import { clearSigningIn } from "@/lib/auth/account-cookie";
import { withUsername } from "@/lib/auth/finish-sign-up";
import { askWhoIsSignedIn, openSession, pause, type SignedIn } from "@/lib/auth/open-session";
import { DEFAULT_RETURN, GOOGLE_RETURN, returnPathFrom, withGoogle, withReturn } from "@/lib/auth/return-path";

type Problem = "not-ready" | "unreachable" | "known";
interface StepProps { target: string; onProblem: (problem: Problem) => void }

const refusal = (error: unknown) => (error as { errors?: { code?: string; meta?: { paramName?: string } }[] } | null)?.errors?.[0];
const ROUNDS = 2;

/**
 * Google gave an account, and the service still wants something. A made-up user name settles the only known case.
 *
 * This can run a second time after the work is done: the page was loaded again, or a reply was lost on the way. Then
 * there is nothing left to finish and the person is signed in. So the service is asked before anyone sees a problem.
 */
function Finish({ target, onProblem }: StepProps) {
  const clerk = useClerk();
  const { isLoaded, signUp, setActive } = useSignUp();
  const started = useRef(false);
  useEffect(() => {
    if (!isLoaded || started.current) return;
    started.current = true;
    void (async () => {
      for (let round = 1; ; round += 1) {
        let refused: ReturnType<typeof refusal>, lost = false;
        try {
          const done = await withUsername(signUp, signUp.emailAddress ?? "");
          if (done.status === "complete" && done.createdSessionId) {
            await openSession(setActive, done.createdSessionId);
            return window.location.replace(target);
          }
        } catch (error) {
          refused = refusal(error);
          lost = !refused;
        }
        const answer = await askWhoIsSignedIn(clerk);
        if (answer === "yes") return window.location.replace(target);
        if (refused?.code === "form_identifier_exists" && refused.meta?.paramName === "email_address") return onProblem("known");
        // A request that was lost on the way is worth sending once more. A refusal is not.
        if (!lost || round >= ROUNDS) return onProblem(answer === "no" ? "not-ready" : "unreachable");
      }
    })();
  }, [clerk, isLoaded, signUp, setActive, target, onProblem]);
  return null;
}

/** When to look, in ms after the page opened. A slow phone is still working at the first ones, so only the last may say no. */
const LOOKS = [4_000, 8_000, 14_000, 22_000, 32_000];

/** Beside the service's own step, which stays silent when it fails or when there is nothing left to do (the Back button). */
function Watch({ target, onProblem }: StepProps) {
  const clerk = useClerk();
  const latest = useRef(clerk);
  useEffect(() => { latest.current = clerk; });
  useEffect(() => {
    let gone = false;
    void (async () => {
      let answer: SignedIn = "unreachable", before = 0;
      for (const look of LOOKS) {
        await pause(look - before);
        before = look;
        if (gone) return;
        if (latest.current.client) answer = await askWhoIsSignedIn(latest.current, []);
        if (gone) return;
        if (answer === "yes") return window.location.replace(target);
      }
      onProblem(answer === "no" ? "not-ready" : "unreachable");
    })();
    return () => { gone = true; };
  }, [target, onProblem]);
  return null;
}

/**
 * Where Google sends people back to.
 *
 * Someone with an account passes straight through. Someone without one has only proved who they are: the account is
 * made here. Without this page they came back signed out, with no message. Someone who said no on Google's page goes
 * back to the sign-in page, which says so.
 */
export default function GoogleReturn({ search }: { search: string }) {
  const path = returnPathFrom(search);
  const target = path ?? DEFAULT_RETURN;
  const [problem, setProblem] = useState<Problem | null>(null);
  const signIn = withReturn("/signin", path), signUp = withReturn("/signup", path);
  const step = new URLSearchParams(search).get("step");
  const at = (next: "finish" | "known") => `${GOOGLE_RETURN}?${new URLSearchParams({ step: next, ...(path && { return_to: path }) })}`;
  /** The address has an account here that Google alone may not open. */
  const known = step === "known" || problem === "known";
  const stuck = problem === "not-ready", unreachable = problem === "unreachable";
  const [title, text] = stuck
    ? ["Your account is not ready yet", "Google confirmed your address, but the account could not be finished. Create it with your email instead."]
    : unreachable ? ["We could not reach the sign-in service", "Check your connection, then try again. Nothing you did is lost."]
    : known ? ["You already have an account", "This address already has a CRUX account. Sign in with your email and password this time."]
      : ["Signing you in", "Google sent you back. This takes a moment."];

  useEffect(() => { if (problem || known) clearSigningIn(); }, [problem, known]);

  return (
    <div className="mx-auto w-full max-w-[400px]">
      <h1 className="text-[28px] font-bold leading-[1.1] tracking-[-0.03em] text-[var(--color-crux-text-primary)] md:text-[32px]">{title}</h1>
      <p role="status" className="mt-2.5 text-[15px] leading-[1.55] text-[var(--color-crux-text-secondary)]">{text}</p>
      {problem || known ? null : step === "finish"
        ? <Finish target={target} onProblem={setProblem} />
        : (<>
          <Watch target={target} onProblem={setProblem} />
          <AuthenticateWithRedirectCallback
            signInUrl={withGoogle("/signin", path, "stopped")} signUpUrl={withGoogle("/signup", path, "stopped")}
            continueSignUpUrl={at("finish")} verifyEmailAddressUrl={at("finish")}
            firstFactorUrl={at("known")} secondFactorUrl={at("known")} resetPasswordUrl={withReturn("/forgot-password", path)}
            signInFallbackRedirectUrl={target} signUpFallbackRedirectUrl={target}
          />
        </>)}
      <p className="mt-6 flex flex-wrap gap-x-5 text-[14px] font-medium text-[var(--color-crux-green-dark)]">
        {unreachable && <button type="button" onClick={() => window.location.reload()} className="inline-flex min-h-11 items-center underline underline-offset-4">Try again</button>}
        {stuck && <Link href={signUp} className="inline-flex min-h-11 items-center underline underline-offset-4">Create an account</Link>}
        <Link href={signIn} className="inline-flex min-h-11 items-center underline underline-offset-4">Back to sign in</Link>
      </p>
    </div>
  );
}
