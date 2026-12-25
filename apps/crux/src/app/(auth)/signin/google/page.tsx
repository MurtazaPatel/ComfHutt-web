import type { Metadata } from "next";
import AuthLayoutClient from "@/components/auth/AuthLayoutClient";
import GoogleReturn from "@/components/auth/GoogleReturn";

export const metadata: Metadata = { title: "Signing you in", robots: { index: false } };

/** SocialAuth.tsx sends people here on their way back from Google. */
export default async function GoogleReturnPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { return_to: path, step } = await searchParams;
  const search = new URLSearchParams(Object.entries({ return_to: path, step }).flatMap(([key, value]) => (typeof value === "string" ? [[key, value]] : [])));
  return <AuthLayoutClient variant="signin"><GoogleReturn search={search.toString()} /></AuthLayoutClient>;
}
