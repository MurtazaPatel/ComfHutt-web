import type { NextConfig } from "next";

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

export default nextConfig;
