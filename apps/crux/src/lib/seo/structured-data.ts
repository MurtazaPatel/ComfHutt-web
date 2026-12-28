import { SITE_URL } from "@/config/site";
import type { GradePayload } from "@/lib/fg1/types";
import { namedLetter } from "./projects";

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
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "CRUX", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: project.name, item: url },
      ],
    },
  ];
}

/** Safe inside a script element: a stored name can never close it. */
export const jsonLdText = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c");
