import { ASK_CHAT_ENABLED } from "@/config/ask";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /score/[id] pages are ad-hoc anonymous lookups (UUID URLs, thin
        // content) — not an SEO asset. The evergreen, indexable equivalent
        // is the programmatic /property/[slug] corpus (see sitemap.ts).
        // /ask is public. /ask/saved and its neighbours show only what one person kept.
        disallow: ["/dashboard", "/onboarding", "/signin", "/signup", "/api/", "/score/", ...(ASK_CHAT_ENABLED ? ["/ask/"] : [])],
      },
    ],
    sitemap: "https://crux.comfhutt.com/sitemap.xml",
  };
}
