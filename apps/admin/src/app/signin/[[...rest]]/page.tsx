import { SignIn } from "@clerk/nextjs";

/** Says nothing about what is behind it. */
export default function SignInPage() {
  return <main className="grid min-h-dvh place-items-center px-4 py-10"><SignIn withSignUp={false} fallbackRedirectUrl="/" /></main>;
}
