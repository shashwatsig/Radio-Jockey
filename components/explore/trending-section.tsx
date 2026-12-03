"use client";

import { TrackCard } from "@/components/music/track-card";
import { getTracksByIds, trendingTrackIds } from "@/data/music";

export function TrendingSection() {
  const trending = getTracksByIds(trendingTrackIds);
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {trending.map((track, i) => (
        <li key={track.id}>
          <TrackCard track={track} rank={i + 1} />
        </li>
      ))}
    </ul>
  );
}
