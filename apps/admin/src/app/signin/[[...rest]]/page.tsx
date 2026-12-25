import { SignIn } from "@clerk/nextjs";

/** Says nothing about what is behind it. No sign-up link: that page is for buyers and ends on the CRUX website. */
export default function SignInPage() {
  return <main className="grid min-h-dvh place-items-center px-4 py-10"><SignIn withSignUp={false} fallbackRedirectUrl="/" appearance={{ elements: { footerAction: { display: "none" } } }} /></main>;
}
