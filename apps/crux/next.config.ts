import { createHash } from "node:crypto";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { LANGUAGE_COOKIE } from "./src/lib/ask/language";

/**
 * The name the sign-in service gives its "signed in since" cookie on this site: a fixed ending made from the public key.
 * Public pages read that cookie instead of loading the service (src/lib/auth/account-cookie.ts).
 */
function accountCookie(key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY): string {
  return key ? `__client_uat_${createHash("sha1").update(key).digest("base64").replaceAll("+", "-").replaceAll("/", "_").slice(0, 8)}` : "";
}

/**
 * The chat pages exist in two languages at one address, and this chooses which one is sent, so the page is in the right
 * language from the first moment. What someone chose comes first. Without a choice, Gujarati for browsers that list it.
 */
type Has = { type: "cookie" | "header"; key: string; value?: string }[];
function gujaratiPages() {
  if (process.env.NEXT_PUBLIC_CRUX_CHAT !== "1") return [];
  const readers: { has: Has; missing?: Has }[] = [
    { has: [{ type: "cookie", key: LANGUAGE_COOKIE, value: "gu" }] },
    { has: [{ type: "header", key: "accept-language", value: "(?:.*[,\\s])?[gG][uU](?:[-;,].*)?" }], missing: [{ type: "cookie", key: LANGUAGE_COOKIE, value: "(?:en|gu)" }] },
  ];
  return ["/ask", "/ask/:view(saved|compare|checklist|usage)", "/ask/reports", "/ask/reports/:id([\\w-]{1,64})", "/ask/chats/:id([\\w-]{36})", "/ask/settings", "/p/:id(\\d{1,10})"].flatMap((source) => readers.map((reader) => ({ source, destination: `/gu${source.replace(/\(.*\)/, "")}`, ...reader })));
}

/**
 * Where the old dashboard addresses lead. With the chat switch on, everything is in the chat. With it off the dashboard is
 * as it was, and only Lens is gone. The page someone arrives at does its own check of who they are.
 */
function oldDashboard() {
  const to = (source: string, destination: string) => ({ source, destination, permanent: false });
  if (process.env.NEXT_PUBLIC_CRUX_CHAT !== "1") return [to("/dashboard/lens/:path*", "/dashboard")];
  return [
    to("/dashboard", "/ask"),
    to("/dashboard/properties", "/ask/saved"),
    // Both showed one result of the old service. Its number is not one of the public list.
    to("/dashboard/properties/:id([\\w-]{1,64})", "/ask/reports/:id"),
    to("/dashboard/reports", "/ask/reports"),
    to("/dashboard/reports/:id([\\w-]{1,64})", "/ask/reports/:id"),
    to("/dashboard/settings", "/ask/settings"),
    // Lens could name a project of the public list, or one of the old service that the chat does not know.
    to("/dashboard/lens/:id(\\d{1,10})", "/p/:id"),
    to("/dashboard/lens/:path*", "/ask"),
  ];
}

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_ACCOUNT_COOKIE: accountCookie() },
  /* config options here */
  reactCompiler: true,
  transpilePackages: ['ogl'],
  async rewrites() {
    return { beforeFiles: gujaratiPages(), afterFiles: [], fallback: [] };
  },
  async redirects() {
    return [
      ...oldDashboard(),
      // The Gujarati pages have no address of their own.
      { source: '/gu/:path*', destination: '/:path*', permanent: false },
      // Catalog-only launch: legacy anonymous on-demand scoring is not a public entry point.
      // With the chat switch on, "/score" is the chat. Older /score/<id> links still go to the search box.
      { source: '/score', destination: process.env.NEXT_PUBLIC_CRUX_CHAT === '1' ? '/ask' : '/#search', permanent: false },
      { source: '/score/:path*', destination: '/#search', permanent: false },
      {
        source: '/e',
        destination: '/?utm_source=esummit&utm_medium=qr&utm_campaign=eureka',
        permanent: false,
      },
    ];
  },
};

/**
 * The local preview (scripts/preview/start.sh) stands in for the sign-in service with an invented account,
 * so signed-in pages can be opened without a real one. The stand-in is wired in here and nowhere else, only
 * for `next dev` and only with CRUX_LOCAL_PREVIEW=1. `next build` runs in another phase, so no setting can
 * put it in a built app. It builds into its own folder, so it can run beside a normal `next dev`.
 */
const previewConfig: NextConfig = {
  ...nextConfig,
  distDir: ".next-preview",
  devIndicators: false,
  typescript: { tsconfigPath: "tsconfig.preview.json" },
  turbopack: {
    resolveAlias: {
      "@clerk/nextjs": "./src/preview/clerk.tsx",
      "@clerk/nextjs/legacy": "./src/preview/clerk-legacy.ts",
      "@clerk/nextjs/server": "./src/preview/clerk-server.ts",
      // Nothing is counted in a preview. The link back to the list of pages stands in its place, on every page.
      "@vercel/analytics/react": "./src/preview/all-pages.tsx",
    },
  },
};

export default function config(phase: string): NextConfig {
  return phase === PHASE_DEVELOPMENT_SERVER && process.env.CRUX_LOCAL_PREVIEW === "1" ? previewConfig : nextConfig;
}
