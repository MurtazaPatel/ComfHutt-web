import WaitlistForm from "./WaitlistForm";
import type { CityVote, WaitlistSubmission } from "./WaitlistForm";

export interface PreviewPausedProps {
  onSubmitWaitlist: (submission: WaitlistSubmission) => Promise<void>;
  onVote?: (city: string) => void;
  leaderboard?: CityVote[];
}

export function PreviewPaused({ onSubmitWaitlist, onVote, leaderboard }: PreviewPausedProps) {
  return (
    <main className="min-h-screen bg-crux-bg-primary px-5 py-10 text-crux-text-primary sm:px-8">
      <div className="mx-auto max-w-xl">
        <span className="crux-chip">CRUX Preview</span>
        <h1 className="t-h3 mt-5">Preview paused</h1>
        <p className="t-lead mt-4 text-crux-text-secondary">
          We’re taking a short pause to check the preview. You can still vote for the city you want CRUX to cover next.
        </p>
        <section className="surface-card mt-7 p-5 sm:p-7" aria-labelledby="paused-waitlist">
          <h2 id="paused-waitlist" className="text-lg font-semibold">
            Grade my city
          </h2>
          <WaitlistForm
            className="mt-5"
            onSubmit={onSubmitWaitlist}
            onVote={onVote}
            leaderboard={leaderboard}
          />
        </section>
      </div>
    </main>
  );
}

export default PreviewPaused;
