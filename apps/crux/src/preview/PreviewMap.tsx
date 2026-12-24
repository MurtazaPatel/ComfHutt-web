import { AccountSwitch } from "./AccountSwitch";
import { LimitSamples } from "./LimitSamples";
import { PREVIEW_AREAS, type Access } from "./pages";

const ACCESS: Record<Access, string> = { open: "No sign-in", "sign-in": "Needs sign-in", both: "Opens for anyone, works signed in" };

export function PreviewMap() {
  return (
    <main className="mx-auto w-full max-w-[860px] px-5 py-12 sm:py-16">
      <h1 className="t-h2 text-crux-text-primary">All pages</h1>
      <p className="mt-4 max-w-[62ch] text-[16px] leading-7 text-crux-text-secondary">
        This list is only on this computer. Pages open in this tab, and the small tab on the right edge brings you back here.
      </p>
      <section className="mt-8" aria-labelledby="view-as">
        <h2 id="view-as" className="mb-3 text-[15px] font-semibold text-crux-text-primary">View the site as</h2>
        <AccountSwitch />
        <p className="mt-3 text-[14px] leading-6 text-crux-text-secondary">The account is invented. Nothing you do here reaches a real account.</p>
      </section>
      {PREVIEW_AREAS.map((area) => (
        <section key={area.title} className="mt-12" aria-label={area.title}>
          <h2 className="t-h3 text-crux-text-primary">{area.title}</h2>
          {area.note && <p className="mt-2 text-[14px] leading-6 text-crux-text-secondary">{area.note}</p>}
          <ul className="mt-4 divide-y divide-crux-line overflow-hidden rounded-[var(--radius-panel)] border border-crux-border bg-white">
            {area.pages.map((item) => (
              <li key={item.href}>
                {/* A plain link: each page loads as it would for a visitor who arrives there. */}
                <a href={item.href} className="block px-5 py-4 hover:bg-crux-green-tint focus-visible:outline-offset-[-2px]">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <span className="text-[16px] font-medium text-crux-text-primary">{item.name}</span>
                    <span className="text-[13px] text-crux-text-secondary">{ACCESS[item.access]}</span>
                  </span>
                  <span className="mt-1 block text-[14px] leading-6 text-crux-text-secondary">{item.tryThis}</span>
                  <span className="mt-1 block break-all font-mono text-[12px] text-crux-text-muted">{item.href}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="mt-12" aria-labelledby="limit-samples">
        <h2 id="limit-samples" className="t-h3 text-crux-text-primary">When today’s free questions are used</h2>
        <p className="mt-2 text-[14px] leading-6 text-crux-text-secondary">The chat shows this in place of an answer. Here the buttons do nothing.</p>
        <LimitSamples />
      </section>
    </main>
  );
}
