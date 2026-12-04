import Link from "next/link";
import { MessageSquare, ArrowRight } from "lucide-react";
import { PageHeading, Surface } from "@/components/dashboard/ui/Surface";

export default function LensComingSoonPage() {
  return (
    <div className="mx-auto max-w-[960px] px-4 py-10 sm:px-6">
      <PageHeading title="Lens" subtitle="Coming soon" />

      <Surface className="flex flex-col items-center justify-center py-20 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-crux-bg-accent">
          <MessageSquare className="h-6 w-6 text-crux-green" aria-hidden="true" />
        </div>
        <h2 className="mb-2 text-lg font-semibold text-crux-text-primary">Lens is coming soon</h2>
        <p className="mb-4 max-w-[360px] text-sm text-crux-text-secondary">
          We are rebuilding Lens, the assistant for asking questions about a graded project. Your
          grades and reports are not affected.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-xl bg-crux-green px-4 py-2 text-sm font-medium text-crux-ink transition-colors hover:bg-crux-green-bright focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crux-green focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          Back to dashboard
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Surface>
    </div>
  );
}
