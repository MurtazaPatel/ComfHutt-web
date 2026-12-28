import { ASK_CHAT_ENABLED } from "@/config/ask";
import type { MetadataRoute } from "next";

/**
 * The crawlers of AI answer tools, named so that the invitation is plain. A crawler that finds its own name reads only
 * that group, so the group carries the same closed addresses as everyone's.
 */
const AI_CRAWLERS = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User",
  "PerplexityBot", "Perplexity-User",
  "ClaudeBot", "Claude-SearchBot", "Claude-User",
  "Google-Extended", "Applebot-Extended",
];

export default function robots(): MetadataRoute.Robots {
  // /score/[id] pages are ad-hoc anonymous lookups (UUID URLs, thin content), not something to find in a search.
  // The pages to find are /p/[id] (see sitemap.ts).
  // /ask is public. /ask/saved and its neighbours show only what one person kept.
  // Sign-in and sign-up are not listed: they say "noindex" themselves, which a closed address could not tell anyone.
  // /preview-paused stands in for the home page during a rollback, so it must not say "noindex".
  const disallow = ["/dashboard", "/onboarding", "/api/", "/score/", "/preview-paused", ...(ASK_CHAT_ENABLED ? ["/ask/"] : [])];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: AI_CRAWLERS, allow: "/", disallow },
    ],
    sitemap: "https://crux.comfhutt.com/sitemap.xml",
  };
}
