"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";
import { useSignUp } from "@clerk/nextjs/legacy";
import { clearSigningIn } from "@/lib/auth/account-cookie";
import { withUsername } from "@/lib/auth/finish-sign-up";
import { DEFAULT_RETURN, GOOGLE_RETURN, returnPathFrom, withReturn } from "@/lib/auth/return-path";

/** Google gave an account, and the service still wants something. A made-up user name settles the only known case. */
function Finish({ target, onStuck }: { target: string; onStuck: () => void }) {
  const { isLoaded, signUp, setActive } = useSignUp();
  const started = useRef(false);
  useEffect(() => {
    if (!isLoaded || started.current) return;
    started.current = true;
    void (async () => {
      const done = await withUsername(signUp, signUp.emailAddress ?? "");
      if (done.status !== "complete" || !done.createdSessionId) return onStuck();
      await setActive({ session: done.createdSessionId });
      window.location.replace(target);
    })().catch(onStuck);
  }, [isLoaded, signUp, setActive, target, onStuck]);
  return null;
}

/**
 * Where Google sends people back to.
 *
 * Someone with an account passes straight through. Someone without one has only proved who they are: the account is
 * made here. Without this page they came back signed out, with no message.
 */
export default function GoogleReturn({ search }: { search: string }) {
  const path = returnPathFrom(search);
  const target = path ?? DEFAULT_RETURN;
  const [stuck, setStuck] = useState(false);
  const signIn = withReturn("/signin", path), signUp = withReturn("/signup", path);
  const again = `${GOOGLE_RETURN}?${new URLSearchParams({ step: "finish", ...(path && { return_to: path }) })}`;

  useEffect(() => { if (stuck) clearSigningIn(); }, [stuck]);

  return (
    <div className="mx-auto w-full max-w-[400px]">
      <h1 className="text-[28px] font-bold leading-[1.1] tracking-[-0.03em] text-[var(--color-crux-text-primary)] md:text-[32px]">{stuck ? "Your account is not ready yet" : "Signing you in"}</h1>
      <p role="status" className="mt-2.5 text-[15px] leading-[1.55] text-[var(--color-crux-text-secondary)]">
        {stuck ? "Google confirmed your address, but the account could not be finished. Create it with your email instead." : "Google sent you back. This takes a moment."}
      </p>
      {stuck ? null : new URLSearchParams(search).get("step") === "finish"
        ? <Finish target={target} onStuck={() => setStuck(true)} />
        : <AuthenticateWithRedirectCallback signInUrl={signIn} signUpUrl={signUp} continueSignUpUrl={again} signInFallbackRedirectUrl={target} signUpFallbackRedirectUrl={target} />}
      {/* The service puts its "not a robot" check here when it wants one for a new account. */}
      <div id="clerk-captcha" className="mt-6" />
      <p className="mt-6 flex flex-wrap gap-x-5 text-[14px] font-medium text-[var(--color-crux-green-dark)]">
        {stuck && <Link href={signUp} className="inline-flex min-h-11 items-center underline underline-offset-4">Create an account</Link>}
        <Link href={signIn} className="inline-flex min-h-11 items-center underline underline-offset-4">Back to sign in</Link>
      </p>
    </div>
  );
}
