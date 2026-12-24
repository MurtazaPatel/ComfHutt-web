import type { useSignUp } from "@clerk/nextjs/legacy";

type SignUp = NonNullable<ReturnType<typeof useSignUp>["signUp"]>;
export type SignUpAttempt = Awaited<ReturnType<SignUp["create"]>>;

/**
 * CRUX knows people by email. If the sign-in service also insists on a user name, one is made up from the email, so
 * nobody is stopped by a field they were never shown. Nothing happens where the service does not ask for one.
 */
export async function withUsername(attempt: SignUpAttempt, email: string): Promise<SignUpAttempt> {
  if (attempt.status === "complete" || !attempt.missingFields?.includes("username")) return attempt;
  const base = email.trim().split("@")[0]!.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 20) || "crux";
  return attempt.update({ username: `${base}_${Math.random().toString(36).slice(2, 7)}` });
}
