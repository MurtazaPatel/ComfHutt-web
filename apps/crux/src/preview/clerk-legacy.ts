"use client";

import { PREVIEW_EMAIL, PREVIEW_HINT } from "./account";
import { PREVIEW_GOOGLE, setPreviewAccount } from "./session";

/** Stands in for "@clerk/nextjs/legacy" in the local preview only (see next.config.ts). */
const refuse = (message: string): never => { throw { errors: [{ message }] }; };
const needsPreviewEmail = (email: unknown) => { if (typeof email !== "string" || !PREVIEW_EMAIL.test(email)) refuse(PREVIEW_HINT); };
const complete = { status: "complete" as const, createdSessionId: "member" };

const signIn = {
  createdSessionId: null as string | null,
  async create({ identifier }: { identifier?: string; strategy?: string; password?: string }) {
    needsPreviewEmail(identifier);
    return complete;
  },
  async attemptFirstFactor() { return complete; },
  /** No Google here: straight back, as someone whose address has no account yet. */
  async authenticateWithRedirect({ redirectUrl }: { redirectUrl: string }) { sessionStorage.setItem(PREVIEW_GOOGLE, "1"); window.location.href = redirectUrl; },
};

const finished = { status: "complete" as const, createdSessionId: "new", missingFields: [] as string[], unverifiedFields: [] as string[] };
const signUp = {
  status: "missing_requirements" as const, missingFields: ["username"], emailAddress: "demo@example.com",
  async update() { return finished; },
  async create({ emailAddress }: { emailAddress: string }) {
    needsPreviewEmail(emailAddress);
    return { ...finished, status: "missing_requirements" as const, createdSessionId: null };
  },
  /** No email is sent. Any six digits are accepted. */
  async prepareEmailAddressVerification() {},
  async attemptEmailAddressVerification() { return finished; },
};

async function setActive({ session }: { session: string }) {
  setPreviewAccount(session === "new" ? "new" : "member");
}

export const useSignIn = () => ({ isLoaded: true as const, signIn, setActive });
export const useSignUp = () => ({ isLoaded: true as const, signUp, setActive });
