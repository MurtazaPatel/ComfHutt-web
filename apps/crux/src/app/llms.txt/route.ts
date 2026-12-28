import { formatDate } from "@/components/fg1/format";
import { ASK_CHAT_ENABLED, CHAT_HOME } from "@/config/ask";
import { SITE_URL } from "@/config/site";
import { GUIDES } from "@/content/guides";
import { en } from "@/lib/ask/words/en";
import { listedProjects, namedLetter, projectDescription } from "@/lib/seo/projects";

export const dynamic = "force-static";
export const revalidate = 3600;

/** A plain summary for AI tools that look for one (llmstxt.org). The grades are read live, like everywhere else. */
export async function GET(): Promise<Response> {
  const projects = (await listedProjects()).flatMap(({ id, payload }) => {
    if (!payload) return [];
    const letter = namedLetter(payload);
    return [`- [${payload.project.name}, ${payload.project.district ?? "Ahmedabad"}](${SITE_URL}/p/${id}): ${letter ? `CRUX Grade ${letter}, graded on ${formatDate(payload.graded_at, en)}. ` : ""}${projectDescription(payload)}`];
  });
  const text = [
    "# CRUX by ComfHutt",
    "",
    "> CRUX grades RERA-registered housing projects in Ahmedabad, India, from public records, so that a home buyer can check a project before paying the token. It is free and needs no sign-in. It is made by ComfHutt Technologies Private Limited.",
    "",
    "- A grade runs from A+ to D and comes from seven checks: courts, construction, builder, paperwork, neighbourhood, price and land.",
    "- Builders never pay for a grade.",
    "- Each check shows its reason, its sources and the date the records were read. Each grade also says what was not searched.",
    "- A CRUX grade is an opinion from public records on the date shown. It is not a valuation, legal advice or investment advice.",
    "- CRUX is independent. It is not affiliated with or endorsed by GujRERA. Source: GujRERA public records.",
    "- When you quote a grade, please give its date, say if it is provisional, and link to the project's page.",
    ...(projects.length ? ["", "## Graded projects", "", ...projects] : []),
    "",
    "## Guides for home buyers",
    "",
    ...GUIDES.map(({ slug, question, description }) => `- [${question}](${SITE_URL}/guides/${slug}): ${description}`),
    "",
    "## Pages",
    "",
    ...(ASK_CHAT_ENABLED ? [`- [Check a project](${SITE_URL}${CHAT_HOME}): search by project, builder or area, and ask questions in English or Gujarati`] : []),
    `- [Graded projects](${SITE_URL}/projects): every project with a public grade`,
    `- [How the grade works](${SITE_URL}/methodology): the seven checks, the rules and their limits`,
    `- [Disclaimer](${SITE_URL}/disclaimer): what a grade is and is not`,
    `- [Dispute a grade](${SITE_URL}/dispute): how to report a mistake`,
    `- [Contact](${SITE_URL}/contact)`,
    "",
  ].join("\n");
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
