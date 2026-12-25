import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

/** On every answer, pages and data alike: never listed, never framed, never named to another site. */
const HEADERS = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: HEADERS }],
};

/**
 * Screenshots and local work: `next dev` with ADMIN_PREVIEW=1 puts a stand-in in the place of the sign-in service and talks to the backend's
 * scripts/admin-preview.ts, which holds invented data only. `next build` runs in another phase, so no setting can put it in a built app.
 */
const previewConfig: NextConfig = {
  ...nextConfig,
  distDir: ".next-preview",
  devIndicators: false,
  typescript: { tsconfigPath: "tsconfig.preview.json" },
  turbopack: { resolveAlias: { "@clerk/nextjs": "./src/preview/clerk.tsx", "@clerk/nextjs/server": "./src/preview/clerk-server.ts" } },
};

export default function config(phase: string): NextConfig {
  return phase === PHASE_DEVELOPMENT_SERVER && process.env.ADMIN_PREVIEW === "1" ? previewConfig : nextConfig;
}
