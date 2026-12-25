import { PHASE_PRODUCTION_SERVER } from "next/constants";
import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";

describe("catalog-only public routes", () => {
  it("redirects legacy anonymous on-demand scoring to the catalog", async () => {
    const redirects = await nextConfig(PHASE_PRODUCTION_SERVER).redirects!();
    expect(redirects).toEqual(expect.arrayContaining([
      expect.objectContaining({ source: "/score", destination: "/#search", permanent: false }),
      expect.objectContaining({ source: "/score/:path*", destination: "/#search", permanent: false }),
    ]));
  });

  it("keeps the QR route on the catalog with event attribution", async () => {
    const redirects = await nextConfig(PHASE_PRODUCTION_SERVER).redirects!();
    expect(redirects).toEqual(expect.arrayContaining([
      expect.objectContaining({ source: "/e", destination: "/?utm_source=esummit&utm_medium=qr&utm_campaign=eureka" }),
    ]));
  });
});
