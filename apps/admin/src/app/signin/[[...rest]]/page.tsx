import { SignIn } from "@clerk/nextjs";
import { SIGN_IN_LOOK } from "@/lib/signin";

/** Says nothing about what is behind it. No sign-up link: that page is for buyers and ends on the CRUX website. */
export default function SignInPage() {
  return (
    <main className="glow grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-[400px]">
        <SignIn withSignUp={false} fallbackRedirectUrl="/" appearance={SIGN_IN_LOOK} />
        <p className="mt-4 text-center text-[13px] text-text-2">You stay signed in for up to 7 days on this device.</p>
      </div>
    </main>
  );
}
