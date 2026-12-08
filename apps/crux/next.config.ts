import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  transpilePackages: ['ogl'],
  async redirects() {
    return [
      {
        source: '/e',
        destination: '/?utm_source=esummit&utm_medium=qr&utm_campaign=eureka',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
