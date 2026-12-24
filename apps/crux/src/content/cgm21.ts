/** Public, plain-language descriptions of the current CGM-2.1 checks. No archived 1.x module names. */
export const CGM21_CHECKS = [
  { code: "L", name: "Legal Safety", body: "High Court judgments and RERA tribunal cases, with their sources. Each grade names every court it has not searched, so a gap never reads as ‘clean’." },
  { code: "D", name: "Delivery Track", body: "This project’s funding cover, work pace, RERA date, extensions, bookings and filing punctuality, read from its own filings." },
  { code: "B", name: "Builder Reliability", body: "The builder’s other GujRERA projects: finished, running or late. Where we have not read them yet, the grade says so and uses a neutral score." },
  { code: "C", name: "Paperwork & Approvals", body: "Registration validity, required papers and approvals, current filings, and whether different parts of the record agree." },
  { code: "X", name: "Location & Livability", body: "Commute, daily needs, services, employment and habitation from stored map and government data. Limited map data is explained, never marked down." },
  { code: "P", name: "Price Fairness", body: "The declared price, with its filing date, compared with similar permitted records up to 24 months old. A fair-range comparison, not a valuation." },
  { code: "Z", name: "Land & Build Potential", body: "What the approved plan and land papers allow on the plot, and the conditions printed on them. A figure we cannot confirm is named, never guessed." },
] as const;
