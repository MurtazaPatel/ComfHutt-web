import { SITE_URL } from "@/config/site";
import type { Guide } from "@/content/guides";
import type { GradePayload } from "@/lib/fg1/types";
import { namedLetter } from "./projects";

/** Where a page sits, starting from the home page. */
export function breadcrumbs(...steps: [name: string, url: string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [["CRUX", `${SITE_URL}/`] as const, ...steps].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
  };
}

/** A guide as data: who wrote it, when its facts were last checked, and what it draws on. */
export function guideJsonLd(guide: Guide) {
  const url = `${SITE_URL}/guides/${guide.slug}`;
  const organization = { "@id": `${SITE_URL}/#organization` };
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": url,
      url,
      mainEntityOfPage: url,
      headline: guide.question,
      description: guide.description,
      inLanguage: "en-IN",
      dateModified: guide.checkedOn,
      author: organization,
      publisher: organization,
      image: `${SITE_URL}/opengraph-image`,
      citation: guide.sources.map(({ href }) => href),
    },
    breadcrumbs(["Buyer guides", `${SITE_URL}/guides`], [guide.short, url]),
  ];
}

/** Questions that stand on the page with their answers, word for word. */
export const faqJsonLd = (guides: readonly Guide[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: guides.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })),
});

/**
 * A project page as data. It says what the page says and no more. The grade is CRUX's opinion, so it is a named
 * property and never a schema.org rating or review: those stand for what customers said.
 */
export function projectJsonLd(payload: GradePayload) {
  const { project } = payload;
  const url = `${SITE_URL}/p/${project.project_id}`;
  const letter = namedLetter(payload);
  const residential = /residential/i.test(project.project_type ?? "");
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": url,
      url,
      name: project.name,
      inLanguage: "en-IN",
      dateModified: payload.graded_at,
      publisher: { "@id": `${SITE_URL}/#organization` },
      about: {
        "@type": residential ? "ApartmentComplex" : "Place",
        name: project.name,
        address: {
          "@type": "PostalAddress",
          ...(project.district ? { addressLocality: project.district } : {}),
          addressRegion: "Gujarat",
          addressCountry: "IN",
        },
        ...(residential && project.total_units ? { numberOfAccommodationUnits: { "@type": "QuantitativeValue", value: project.total_units } } : {}),
        ...(project.rera_registration ? { identifier: { "@type": "PropertyValue", propertyID: "GujRERA registration", value: project.rera_registration } } : {}),
        ...(letter ? { additionalProperty: { "@type": "PropertyValue", name: "CRUX Grade", value: letter, description: "CRUX's opinion from public records. Not a valuation." } } : {}),
      },
    },
    breadcrumbs([project.name, url]),
  ];
}

/** Safe inside a script element: a stored name can never close it. */
export const jsonLdText = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c");
