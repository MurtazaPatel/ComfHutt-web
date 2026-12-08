import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  transpilePackages: ['ogl'],
  async redirects() {
    return [
      // Catalog-only launch: legacy anonymous on-demand scoring is not a public entry point.
      { source: '/score', destination: '/#search', permanent: false },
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
