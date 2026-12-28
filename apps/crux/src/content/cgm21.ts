/** Public, plain-language descriptions of the current CGM-2.1 checks. `plain` is the short name the home page uses, the same as in its example report. No archived 1.x module names. */
export const CGM21_CHECKS = [
  { code: "L", name: "Legal Safety", plain: "Courts", body: "High Court judgments and RERA tribunal cases, with their sources. Each grade names every court it has not searched, so a gap never reads as ‘clean’." },
  { code: "D", name: "Delivery Track", plain: "Construction", body: "This project’s funding cover, work pace, RERA date, extensions, bookings and filing punctuality, read from its own filings." },
  { code: "B", name: "Builder Reliability", plain: "Builder", body: "The builder’s other GujRERA projects: finished, running or late. Where we have not read them yet, the grade says so and uses a neutral score." },
  { code: "C", name: "Paperwork & Approvals", plain: "Paperwork", body: "Registration validity, required papers and approvals, current filings, and whether different parts of the record agree." },
  { code: "X", name: "Location & Livability", plain: "Neighbourhood", body: "Commute, daily needs, services, employment and habitation from stored map data. Limited map data is explained, never marked down." },
  { code: "P", name: "Price Fairness", plain: "Price", body: "The average declared price of unsold units, per sq ft of carpet area, with its filing date, compared with nearby projects’ filings up to 24 months old. Where a project also has shops, the grade says if the price is for homes only. A fair-range comparison, not a valuation." },
  { code: "Z", name: "Land & Build Potential", plain: "Land", body: "What the approved plan and land papers allow on the plot, and the conditions printed on them. A figure we cannot confirm is named, never guessed." },
] as const;
