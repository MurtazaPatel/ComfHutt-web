import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { previewEnabled } from "@/preview/enabled";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview: all pages", robots: { index: false, follow: false } };

/** Local preview only. On any production build, and without the setting, this page does not exist. */
export default async function PreviewMapPage() {
  if (!previewEnabled()) notFound();
  const { PreviewMap } = await import("@/preview/PreviewMap");
  return <PreviewMap />;
}
