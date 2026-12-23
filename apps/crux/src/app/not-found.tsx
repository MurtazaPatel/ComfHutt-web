import { gradeHref } from "@/config/ask";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="crux-container flex min-h-[70vh] flex-1 items-center py-16">
      <section className="mx-auto w-full max-w-xl text-center">
        <p className="t-eyebrow text-crux-green-dark">CRUX Preview · 404</p>
        <h1 className="t-h2 mt-4 text-crux-text-primary">We couldn’t find that page.</h1>
        <p className="mx-auto mt-5 max-w-[46ch] text-[15px] leading-relaxed text-crux-text-secondary">
          The link may be old or mistyped. Search for a registered project instead, or ask to be notified if it is not in our records yet.
        </p>
        <Link href={gradeHref()} className="btn-crux mt-8 min-h-12 px-6">Find a project</Link>
      </section>
    </main>
  );
}
