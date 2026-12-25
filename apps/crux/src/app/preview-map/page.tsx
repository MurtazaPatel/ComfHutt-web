import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { previewEnabled } from "@/preview/enabled";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview: all pages", robots: { index: false, follow: false } };

/** Decided while building, so a built app does not even carry the code of the list. */
const loadMap = process.env.NODE_ENV === "production" ? null : () => import("@/preview/PreviewMap");

/** Local preview only. On any production build, and without the setting, this page does not exist. */
export default async function PreviewMapPage() {
  if (!loadMap || !previewEnabled()) notFound();
  const { PreviewMap } = await loadMap();
  return <PreviewMap />;
}
