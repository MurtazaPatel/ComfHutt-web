import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";

/** Nothing to find here for someone searching. robots.ts leaves these addresses open, so that this can be read. */
export const metadata: Metadata = { title: "Your account", robots: { index: false, follow: true } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <ClerkProvider>{children}</ClerkProvider>;
}
