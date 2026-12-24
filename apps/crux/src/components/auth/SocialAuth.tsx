"use client";

import { useState, useEffect } from "react";
import { useSignIn } from "@clerk/nextjs/legacy";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { clearSigningIn, markSigningIn } from "@/lib/auth/account-cookie";
import { DEFAULT_RETURN, GOOGLE_RETURN, returnPathFrom, withReturn } from "@/lib/auth/return-path";
import { Loader2 } from "lucide-react";

export default function SocialAuth() {
  const { signIn, isLoaded } = useSignIn();
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.push(returnPathFrom(window.location.search) ?? DEFAULT_RETURN);
    }
  }, [isLoaded, isSignedIn, router]);

  if (!isLoaded) return null;

  const signInWith = async (strategy: string) => {
    setLoadingProvider(strategy);
    try {
      if (typeof window === "undefined") return;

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
    }
  };

  return (
    <button
      type="button"
      disabled={loadingProvider !== null}
      onClick={() => signInWith("oauth_google")}
      className="btn-crux btn-crux--outline btn-crux--block min-h-12 gap-3 text-[15px] text-[var(--color-crux-text-primary)]"
    >
      {loadingProvider === "oauth_google" ? (
        <Loader2 className="w-4 h-4 animate-spin text-[var(--color-crux-text-muted)]" />
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
      )}
      Continue with Google
    </button>
  );
}