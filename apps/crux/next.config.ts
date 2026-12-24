import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  transpilePackages: ['ogl'],
  async redirects() {
    return [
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
    },
  },
};

export default function config(phase: string): NextConfig {
  return phase === PHASE_DEVELOPMENT_SERVER && process.env.CRUX_LOCAL_PREVIEW === "1" ? previewConfig : nextConfig;
}
