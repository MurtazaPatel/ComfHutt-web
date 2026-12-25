"use client";

import { gradeHref } from "@/config/ask";
import Link from "next/link";

export default function ErrorPage({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <main className="crux-container flex min-h-[70vh] flex-1 items-center py-16">
      <section className="surface-card mx-auto w-full max-w-xl p-7 text-center md:p-10" aria-labelledby="error-title">
        <p className="t-eyebrow text-crux-green-dark">CRUX Preview</p>
        <h1 id="error-title" className="t-h2 mt-4 text-crux-text-primary">That page didn’t load properly.</h1>
        <p className="mx-auto mt-5 max-w-[46ch] text-[15px] leading-relaxed text-crux-text-secondary">
          Your search is safe. Try once more, or go back to the project search. If the problem continues, our bundled booth grades may still be available.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={retry} className="btn-crux min-h-12 px-6">Try again</button>
          <Link href={gradeHref()} className="btn-crux btn-crux--outline min-h-12 px-6">Back to search</Link>
        </div>
      </section>
    </main>
  );
}
