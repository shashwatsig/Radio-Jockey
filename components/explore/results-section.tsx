"use client";

import { RefreshCw, SearchX, WifiOff, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ProviderNotices } from "@/components/explore/provider-notices";
import { TrackSkeletonGrid } from "@/components/explore/track-skeleton";
import { TrackCard } from "@/components/music/track-card";
import { genres, getGenre, getMood } from "@/data/categories";
import type { GenreId } from "@/data/music";
import type { Filters } from "@/lib/search";
import type { useMusicFeed } from "@/lib/music/use-music-feed";
import { providerMeta } from "@/lib/music/types";

type ResultsSectionProps = {
  feed: ReturnType<typeof useMusicFeed>;
  filters: Filters;
  onClearQuery: () => void;
  onClearGenre: () => void;
  onClearMood: () => void;
  onClearAll: () => void;
  onQuickGenre: (genre: GenreId) => void;
};

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove filter ${label}`}
      className="inline-flex items-center gap-1.5 rounded-full border border-amber/50 bg-walnut/40 px-3 py-1.5 text-sm text-cream outline-none transition-colors hover:bg-walnut/70 focus-visible:ring-2 focus-visible:ring-gold"
    >
      {label}
      <X className="size-3.5 text-amber" aria-hidden="true" />
    </button>
  );
}

export function ResultsSection({
  feed,
  filters,
  onClearQuery,
  onClearGenre,
  onClearMood,
  onClearAll,
  onQuickGenre,
}: ResultsSectionProps) {
  const { query, genre, mood } = filters;
  const q = query.trim();
  const { items, status, providers } = feed;
  const sources = providers.filter((p) => p.state === "ok" && p.count > 0).map((p) => providerMeta[p.id].label);

  const summary =
    status === "loading"
      ? "Searching all sources…"
      : status === "error"
        ? "Search failed"
        : items.length === 0
          ? "No songs found"
          : `${items.length} ${items.length === 1 ? "song" : "songs"} from ${sources.join(", ")}${feed.hasMore ? " · more available" : ""}`;

  return (
    <section aria-labelledby="results-heading" className="py-12 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2
            id="results-heading"
            className="font-display text-3xl font-semibold text-cream sm:text-4xl"
          >
            Results
          </h2>
          <p role="status" aria-live="polite" className="mt-2 text-mute">
            {summary}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onClearAll}>
          Clear all
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {q && <FilterChip label={`“${q}”`} onRemove={onClearQuery} />}
        {genre && <FilterChip label={`Genre: ${getGenre(genre).name}`} onRemove={onClearGenre} />}
        {mood && <FilterChip label={`Mood: ${getMood(mood).name}`} onRemove={onClearMood} />}
      </div>

      <ProviderNotices providers={providers} />

      <div className="mt-8">
        {status === "loading" && <TrackSkeletonGrid />}

        {status === "error" && (
          <div
            role="alert"
            className="flex flex-col items-center rounded-2xl border border-dashed border-amber/40 bg-ink-2 px-6 py-14 text-center"
          >
            <span className="inline-flex size-14 items-center justify-center rounded-full bg-walnut/60 text-amber">
              <WifiOff className="size-7" aria-hidden="true" />
            </span>
            <h3 className="mt-5 font-display text-2xl font-semibold text-cream">
              The signal dropped
            </h3>
            <p className="mt-2 max-w-md text-mute">{feed.error}</p>
            <Button variant="amber" className="mt-6" onClick={feed.retry}>
              <RefreshCw /> Try again
            </Button>
          </div>
        )}

        {status === "ready" && items.length > 0 && (
          <>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {items.map((track) => (
                <li key={track.id}>
                  <TrackCard track={track} queue={items} />
                </li>
              ))}
            </ul>
            {feed.error && (
              <p role="alert" className="mt-4 text-center text-sm text-amber">
                {feed.error}
              </p>
            )}
            {feed.hasMore && (
              <div className="mt-8 flex justify-center">
                <Button variant="outline" size="lg" onClick={feed.loadMore} disabled={feed.loadingMore}>
                  {feed.loadingMore ? "Tuning in…" : "Load more songs"}
                </Button>
              </div>
            )}
          </>
        )}

        {status === "ready" && items.length === 0 && (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-gold/30 bg-ink-2 px-6 py-14 text-center">
            <span className="inline-flex size-14 items-center justify-center rounded-full bg-walnut/60 text-amber">
              <SearchX className="size-7" aria-hidden="true" />
            </span>
            <h3 className="mt-5 font-display text-2xl font-semibold text-cream">
              Nothing on this frequency
            </h3>
            <p className="mt-2 max-w-md text-mute">
              {q
                ? `We couldn’t find a match for “${q}” with your current filters.`
                : "No songs match your current filters."}{" "}
              Check the spelling, remove a filter, or try a genre below.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {genres.slice(0, 4).map((g) => (
                <Button key={g.id} variant="outline" size="sm" onClick={() => onQuickGenre(g.id)}>
                  {g.name}
                </Button>
              ))}
            </div>
            <Button variant="amber" className="mt-6" onClick={onClearAll}>
              Clear search and filters
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
