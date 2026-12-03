"use client";

import { SearchX, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TrackCard } from "@/components/music/track-card";
import { getGenre, getMood } from "@/data/categories";
import { genres } from "@/data/categories";
import type { GenreId, Track } from "@/data/music";
import type { Filters } from "@/lib/search";

type ResultsSectionProps = {
  results: Track[];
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
  results,
  filters,
  onClearQuery,
  onClearGenre,
  onClearMood,
  onClearAll,
  onQuickGenre,
}: ResultsSectionProps) {
  const { query, genre, mood } = filters;
  const q = query.trim();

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
            {results.length === 0
              ? "No songs found"
              : `${results.length} ${results.length === 1 ? "song" : "songs"} found`}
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

      {results.length > 0 ? (
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {results.map((track) => (
            <li key={track.id}>
              <TrackCard track={track} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-gold/30 bg-ink-2 px-6 py-14 text-center">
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
    </section>
  );
}
