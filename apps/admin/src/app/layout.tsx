import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", preload: false });

export const metadata: Metadata = { title: "CRUX staff", robots: { index: false, follow: false } };
/** Nothing is prerendered: every page is for one signed-in person. */
export const dynamic = "force-dynamic";

/** The form of the sign-in service would name the product by itself. */
const WORDS = { signIn: { start: { title: "Sign in", subtitle: "Use your work address." } } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body><ClerkProvider signInUrl="/signin" localization={WORDS}>{children}</ClerkProvider></body>
    </html>
  );
}
