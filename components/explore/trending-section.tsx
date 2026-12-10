"use client";

import { FEATURED_COUNT } from "@/components/explore/featured-section";
import { TrackSkeletonGrid } from "@/components/explore/track-skeleton";
import { TrackCard } from "@/components/music/track-card";
import { Button } from "@/components/ui/button";
import type { useMusicFeed } from "@/lib/music/use-music-feed";

export function TrendingSection({
  feed,
  exclude,
}: {
  feed: ReturnType<typeof useMusicFeed>;
  /** Track ids already shown in the featured block. */
  exclude?: Set<string>;
}) {
  if (feed.status === "loading") return <TrackSkeletonGrid count={8} />;
  if (feed.status === "error") {
    return (
      <div role="alert" className="rounded-xl border border-dashed border-amber/40 bg-ink-2 p-8 text-center">
        <p className="text-mute">{feed.error}</p>
        <Button variant="amber" className="mt-4" onClick={feed.retry}>
          Try again
        </Button>
      </div>
    );
  }
  const items = feed.items.filter((t) => !exclude?.has(t.id));
  if (items.length === 0) {
    return <p className="text-mute">No trending songs are available right now.</p>;
  }
  const startRank = exclude && exclude.size > 0 ? FEATURED_COUNT + 1 : 1;
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {items.map((track, i) => (
          <li key={track.id}>
            <TrackCard track={track} queue={feed.items} rank={startRank + i} />
          </li>
        ))}
      </ul>
      {feed.hasMore && (
        <div className="mt-8 flex justify-center">
          <Button variant="outline" size="lg" onClick={feed.loadMore} disabled={feed.loadingMore}>
            {feed.loadingMore ? "Loading more…" : "Load more songs"}
          </Button>
        </div>
      )}
    </>
  );
}
