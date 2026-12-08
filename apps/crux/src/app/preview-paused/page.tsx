"use client";

import { useEffect, useState } from "react";
import { PreviewPaused, type CityVote } from "@/components/fg1";
import { getFg1DataProvider } from "@/lib/fg1/provider";
import { trackEvent, trackPageView } from "@/lib/fg1/analytics";
import { submitWaitlist } from "@/components/free-grade/writes";

export default function PreviewPausedPage() {
  const [leaderboard, setLeaderboard] = useState<CityVote[]>([]);
  useEffect(() => {
    trackPageView();
    let cancelled = false;
    async function load() {
      try {
        const cities = await getFg1DataProvider().getCityCounts();
        if (!cancelled) setLeaderboard(cities);
      } catch { /* no fabricated leaderboard */ }
    }
    void load();
    return () => { cancelled = true; };
  }, []);
  return <PreviewPaused onSubmitWaitlist={submitWaitlist} leaderboard={leaderboard} onVote={(city) => trackEvent("city_vote", { tag: city.slice(0, 40) })} />;
}
