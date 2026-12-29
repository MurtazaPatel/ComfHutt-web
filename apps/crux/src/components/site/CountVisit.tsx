"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackPageView } from "@/lib/fg1/analytics";
import { publicPage } from "@/lib/fg1/public-pages";

/** Shows nothing. Stands on the guides, the project list, the fact sheets and the legal pages and counts one page view. Not in the layout: there it would count addresses that have no page. */
export default function CountVisit() {
  const path = usePathname();
  useEffect(() => {
    const page = publicPage(path);
    if (page) trackPageView(page);
  }, [path]);
  return null;
}
