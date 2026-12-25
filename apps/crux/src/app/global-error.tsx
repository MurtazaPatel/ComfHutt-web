"use client";

import Link from "next/link";
import "./globals.css";

export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-crux-bg-primary font-sans text-crux-text-primary">
        <main className="crux-container flex min-h-screen items-center justify-center py-12">
          <section className="surface-card w-full max-w-lg p-8 text-center">
            <p className="text-[24px] font-bold">CRUX</p>
            <h1 className="t-h3 mt-5">We hit a temporary problem.</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-crux-text-secondary">Nothing you entered has been lost. Please try the page again.</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button type="button" onClick={retry} className="btn-crux min-h-12 px-6">Try again</button>
              <Link href="/" className="btn-crux btn-crux--outline min-h-12 px-6">CRUX home</Link>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
