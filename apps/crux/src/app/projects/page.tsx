import { countsShops } from "@/components/fg1/format";
import type { Metadata } from "next";
import Link from "next/link";
import ReadingPage, { PAGE_TITLE } from "@/components/guides/ReadingPage";
import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import { SITE_URL } from "@/config/site";
import type { GradePayload } from "@/lib/fg1/types";
import { listedProjects } from "@/lib/seo/projects";
import { breadcrumbs } from "@/lib/seo/structured-data";

export const revalidate = 3600;

const title = "Housing projects checked in Ahmedabad";
const description = "Housing projects in Ahmedabad with a CRUX grade: the builder, the RERA date, units booked and declared price, and seven checks from public records. Free to read.";
const images = ["/opengraph-image"];

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/projects" },
  openGraph: { type: "website", url: "/projects", title, description, siteName: "CRUX by ComfHutt", locale: "en_IN", images },
  twitter: { card: "summary_large_image", title, description, images },
};

/** A figure that is not on record is left out. */
const figures = ({ project, facts }: GradePayload) => [
  project.rera_completion_date && `RERA date ${project.rera_completion_date.slice(0, 4)}`,
  facts?.booked_units != null && project.total_units && `${facts.booked_units} of ${project.total_units} units booked${countsShops(project.project_type) ? " (shops included)" : ""}`,
  facts?.price && `₹${facts.price.per_sqft.toLocaleString("en-IN")}/sq ft carpet, ${facts.price.basis === "unbooked" ? "unsold" : "booked"} units`,
].filter(Boolean).join(" · ");

/** The projects with a public grade. No letter stands beside a name here: a grade is read on its own page, with its reasons. */
export default async function ProjectsPage() {
  const projects = await listedProjects();
  return (
    <ReadingPage data={breadcrumbs(["Graded projects", `${SITE_URL}/projects`])}>
      <div className="crux-container max-w-4xl">
        <h1 className={PAGE_TITLE}>{title}</h1>
        <p className="t-lead mt-4 max-w-[60ch] text-crux-text-secondary">Each one has seven checks from public records, with the reason and the source. Open a project to read its grade.</p>
        <ul className="mt-9 overflow-hidden rounded-[var(--radius-panel)] border border-crux-border bg-white">
          {projects.map(({ id, payload }) => (
            <li key={id} className="border-b border-crux-line last:border-0">
              <Link href={`/p/${id}`} className="flex items-center justify-between gap-5 p-5 md:p-6">
                <span className="min-w-0">
                  <span className="block text-[19px] font-semibold tracking-[-0.01em]">{payload?.project.name ?? LAUNCH_PROJECTS.find((project) => project.id === id)?.label}</span>
                  {payload && <span className="mt-1 block text-[14px] text-crux-text-secondary">{payload.project.promoter_name}</span>}
                  {payload && <span className="mt-2 block text-[14px] text-crux-text-secondary">{figures(payload)}</span>}
                </span>
                <span className="shrink-0 text-[14px] font-medium text-crux-green-dark">See grade <span aria-hidden>→</span></span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-[13px] text-crux-text-secondary">Source: GujRERA public records. Not a valuation.</p>
      </div>
    </ReadingPage>
  );
}
