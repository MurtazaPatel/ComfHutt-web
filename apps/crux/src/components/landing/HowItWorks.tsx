const STEPS = [
  {
    title: "Find a registered project",
    body: "Search by project, builder or area. No account and no quota for the free Preview.",
  },
  {
    title: "We show the stored checks",
    body: "CRUX has already read the project’s GujRERA filings and other public records. The short grading view shows the real checks found; it does not contact government sites while you wait. Every grade shows the date its records were read.",
  },
  {
    title: "Read the answer and its limits",
    body: "See a letter grade when the records support one. When they don’t, see what was checked and what is missing. Every scored check explains why and names its source.",
  },
];

/** A short, static explanation below the search-first home. */
export default function HowItWorks() {
  return (
    <section id="how-it-works" className="crux-frame bg-white py-16 md:py-24">
      <div className="crux-container">
        <h2 className="t-h2 text-center text-crux-text-primary">How it works</h2>
        <ol className="mx-auto mt-10 grid max-w-5xl gap-px overflow-hidden rounded-[var(--radius-panel)] border border-crux-border bg-crux-border md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="bg-white p-6 md:p-8">
              <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-full bg-crux-green-tint font-mono text-[14px] font-semibold text-crux-green-dark">
                {index + 1}
              </span>
              <h3 className="t-h3 mt-5 text-crux-text-primary">{step.title}</h3>
              <p className="mt-3 text-pretty text-[14px] leading-relaxed text-crux-text-secondary">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
