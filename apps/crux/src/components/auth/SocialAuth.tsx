"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useSignIn } from "@clerk/nextjs/legacy";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { clearSigningIn, markSigningIn } from "@/lib/auth/account-cookie";
import { DEFAULT_RETURN, GOOGLE_PARAM, GOOGLE_RETURN, returnPathFrom, withReturn } from "@/lib/auth/return-path";
import { Loader2 } from "lucide-react";
import { GoogleMark } from "./GoogleMark";

export default function SocialAuth() {
  const { signIn, isLoaded } = useSignIn();
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.push(returnPathFrom(window.location.search) ?? DEFAULT_RETURN);
    }
  }, [isLoaded, isSignedIn, router]);

  const signInWith = async (strategy: string) => {
    setLoadingProvider(strategy);
    setFailed(false);
    try {
      const { origin, search } = window.location;
      const path = returnPathFrom(search);

      markSigningIn(); // The page they come back to loads the sign-in service only if it knows to expect them.
      await signIn?.authenticateWithRedirect({
        strategy: strategy as "oauth_google",
        // An address with no account yet comes back unfinished, and that page makes the account.
        redirectUrl: `${origin}${withReturn(GOOGLE_RETURN, path)}`,
        redirectUrlComplete: `${origin}${path ?? DEFAULT_RETURN}`,
      });
    } catch {
      clearSigningIn();
      setLoadingProvider(null);
      setFailed(true);
    }
  };

  /** The chat's small sign-in window has no sign-in service of its own, so its Google button leads here and on. */
  const goOn = useEffectEvent(() => {
    const url = new URL(window.location.href);
    const what = url.searchParams.get(GOOGLE_PARAM);
    if (what === "stopped") clearSigningIn();
    if (what !== "start") return;
    // Out of the address first, so that Back from Google does not lead straight to Google again.
    url.searchParams.delete(GOOGLE_PARAM);
    window.history.replaceState(window.history.state, "", url);
    void signInWith("oauth_google");
  });
  useEffect(() => {
    if (!isLoaded || isSignedIn) return;
    const timer = setTimeout(() => goOn());
    return () => clearTimeout(timer);
  }, [isLoaded, isSignedIn]);

  // Back from Google can show this page just as it was left, with the button still busy.
  useEffect(() => {
    const shown = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      clearSigningIn();
      setLoadingProvider(null);
    };
    window.addEventListener("pageshow", shown);
    return () => window.removeEventListener("pageshow", shown);
  }, []);

  if (!isLoaded) return null;

  return (
    <>
    <button
      type="button"
      disabled={loadingProvider !== null}
      onClick={() => signInWith("oauth_google")}
      className="btn-crux btn-crux--outline btn-crux--block min-h-12 gap-3 text-[15px] text-[var(--color-crux-text-primary)]"
    >
      {loadingProvider === "oauth_google" ? (
        <Loader2 className="w-4 h-4 animate-spin text-[var(--color-crux-text-muted)]" />
      ) : (
        <GoogleMark />
      )}
      Continue with Google
    </button>
    {failed && <p role="alert" className="mt-3 text-center text-[13px] leading-5 text-[var(--color-crux-text-secondary)]">Google sign-in could not start. Try again, or use your email.</p>}
    </>
  );
}
