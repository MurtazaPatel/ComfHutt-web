/** Public, plain-language descriptions of the current CGM-2.1 checks. No archived 1.x module names. */
export const CGM21_CHECKS = [
  { code: "L", name: "Legal Safety", body: "GujRERA complaints and CIN-matched insolvency records, with source links. Name-only court matches are never shown or scored; incomplete coverage never means ‘clean’." },
  { code: "D", name: "Delivery Track", body: "This project’s funding cover, work pace, RERA date, extensions, bookings and filing punctuality, read from its own filings." },
  { code: "B", name: "Builder Reliability", body: "The promoter’s other projects in our corpus: completion, delays, complaints, money discipline and occupation history. New-to-records builders are labelled, not judged by their neighbours." },
  { code: "C", name: "Paperwork & Approvals", body: "Registration validity, required papers and approvals, current filings, and whether different parts of the record agree." },
  { code: "X", name: "Location & Livability", body: "Commute, daily needs, services, employment and habitation from stored map and government data. Limited map data is explained, never marked down." },
  { code: "P", name: "Price Fairness", body: "The declared price, with its filing date, compared with similar permitted records up to 24 months old. A fair-range comparison, not a valuation." },
  { code: "Z", name: "Land & Build Potential", body: "Land backing, certainty, permitted use, overlays and build potential where recorded. Missing launch fields say ‘coming soon’ and never lower the grade." },
] as const;
