"use client";

import type { ReactNode } from "react";

/** Stands in for "@clerk/nextjs" in the local preview only (next.config.ts). Nobody is signed in to anything. */
export const ClerkProvider = ({ children }: { children?: ReactNode }) => <>{children}</>;
export const SignIn = () => <p>The sign-in form of the sign-in service stands here.</p>;
export const useClerk = () => ({ signOut: async () => {} });
export const useReverification = <T,>(run: T): T => run;
