import type { MetadataRoute } from "next";

import { ASK_CHAT_ENABLED, CHAT_HOME } from "@/config/ask";
import { GUIDES } from "@/content/guides";
import { LEGAL } from "@/config/legal";
import { SITE_URL } from "@/config/site";
import { listedProjects } from "@/lib/seo/projects";

export const revalidate = 3600;

/**
 * The pages to find in a search. "Last changed" is given only where a real date is known: search engines stop
 * trusting it when it moves by itself.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await listedProjects();
  return [
    { url: SITE_URL },
    ...(ASK_CHAT_ENABLED ? [{ url: `${SITE_URL}${CHAT_HOME}` }] : []),
    // The graded projects: what a buyer types a name to find.
    ...projects.map(({ id, payload }) => ({ url: `${SITE_URL}/p/${id}`, ...(payload ? { lastModified: new Date(payload.graded_at) } : {}) })),
    { url: `${SITE_URL}/projects` },
    { url: `${SITE_URL}/guides` },
    ...GUIDES.map(({ slug, checkedOn }) => ({ url: `${SITE_URL}/guides/${slug}`, lastModified: new Date(checkedOn) })),
    // The method: "our method is published" is only true if this can be reached and found.
    // The legal pages are listed on purpose: the Disclaimer is what a developer served a grade should be able to
    // find and read, and a page nobody can find is not a published correction process.
    ...["/methodology", "/disclaimer", "/terms", "/privacy", "/dispute"].map((path) => ({
      url: `${SITE_URL}${path}`,
      lastModified: new Date(LEGAL.effectiveDate),
    })),
    { url: `${SITE_URL}/contact` },
  ];
}
