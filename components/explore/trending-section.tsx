"use client";

import { Button } from "@/components/ui/button";
import { TrackSkeletonGrid } from "@/components/explore/track-skeleton";
import { TrackCard } from "@/components/music/track-card";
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
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {items.map((track, i) => (
          <li key={track.id}>
            <TrackCard track={track} queue={feed.items} rank={i + 1} />
          </li>
        ))}
      </ul>
      {feed.hasMore && (
        <div className="mt-8 flex justify-center">
          <Button variant="outline" size="lg" onClick={feed.loadMore} disabled={feed.loadingMore}>
            {feed.loadingMore ? "Tuning in…" : "Load more songs"}
          </Button>
        </div>
      )}
    </>
  );
}
