"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";

import { BackgroundPaths } from "@/components/ui/background-paths";
import { SectionHeading } from "@/components/site/section-heading";
import { SearchBar } from "@/components/explore/search-bar";
import { GenreGrid } from "@/components/explore/genre-grid";
import { FeaturedSection } from "@/components/explore/featured-section";
import { TrendingSection } from "@/components/explore/trending-section";
import { MoodPicker } from "@/components/explore/mood-picker";
import { ResultsSection } from "@/components/explore/results-section";
import type { GenreId, MoodId } from "@/data/music";
import {
  applyFilters,
  filtersFromParams,
  type Filters,
  type Suggestion,
} from "@/lib/search";

const container = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";

export function ExploreClient() {
  const params = useSearchParams();
  const [filters, setFilters] = React.useState<Filters>(() => filtersFromParams(params));
  const resultsRef = React.useRef<HTMLDivElement>(null);

  const results = React.useMemo(() => applyFilters(filters), [filters]);
  const isActive = filters.query.trim() !== "" || filters.genre !== null || filters.mood !== null;

  function scrollToResults() {
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  const setQuery = (query: string) => setFilters((f) => ({ ...f, query }));

  function setGenre(genre: GenreId | null) {
    setFilters((f) => ({ ...f, genre }));
    if (genre) scrollToResults();
  }

  function setMood(mood: MoodId | null) {
    setFilters((f) => ({ ...f, mood }));
    if (mood) scrollToResults();
  }

  function pickSuggestion(s: Suggestion) {
    if (s.kind === "genre" && s.genreId) {
      setFilters((f) => ({ ...f, genre: s.genreId ?? null, query: "" }));
    } else {
      setQuery(s.value);
    }
  }

  const clearAll = () => setFilters({ query: "", genre: null, mood: null });

  return (
    <>
      <BackgroundPaths>
        <section
          aria-labelledby="explore-heading"
          className={`${container} flex flex-col items-center pb-16 pt-32 text-center sm:pb-20 sm:pt-36`}
        >
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-gold sm:text-sm">
            Explore Music
          </p>
          <h1
            id="explore-heading"
            className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight text-cream sm:text-5xl lg:text-6xl"
          >
            What would you like to listen to?
          </h1>
          <p className="mt-4 max-w-xl text-base text-mute sm:text-lg">
            Find your next favorite song, artist or sound.
          </p>
          <div className="mt-9 w-full">
            <SearchBar query={filters.query} onQueryChange={setQuery} onPick={pickSuggestion} />
          </div>
        </section>
      </BackgroundPaths>

      <div className={container}>
        <div ref={resultsRef} className="scroll-mt-24">
          {isActive && (
            <ResultsSection
              results={results}
              filters={filters}
              onClearQuery={() => setQuery("")}
              onClearGenre={() => setGenre(null)}
              onClearMood={() => setMood(null)}
              onClearAll={clearAll}
              onQuickGenre={(g) => setFilters({ query: "", genre: g, mood: null })}
            />
          )}
        </div>

        <section aria-labelledby="genres-heading" className="py-12 sm:py-16">
          <SectionHeading
            id="genres-heading"
            eyebrow="Discover"
            title="Browse by genre"
            description="Pick a genre to filter the whole catalogue."
          />
          <div className="mt-8">
            <GenreGrid selected={filters.genre} onSelect={setGenre} />
          </div>
        </section>

        {!isActive && (
          <>
            <section aria-labelledby="featured-heading" className="py-12 sm:py-16">
              <SectionHeading
                id="featured-heading"
                eyebrow="Featured"
                title="Tonight on Radio-Jockey"
                description="Hand-picked sounds from across the dial."
              />
              <div className="mt-8">
                <FeaturedSection />
              </div>
            </section>

            <section aria-labelledby="trending-heading" className="py-12 sm:py-16">
              <SectionHeading
                id="trending-heading"
                eyebrow="Trending"
                title="Trending songs"
                description="What everyone is tuning into right now."
              />
              <div className="mt-8">
                <TrendingSection />
              </div>
            </section>
          </>
        )}
      </div>

      <section
        aria-labelledby="mood-heading"
        className="mt-8 border-t border-gold/10 bg-ink-2 py-16 sm:py-20"
      >
        <div className={container}>
          <SectionHeading
            id="mood-heading"
            eyebrow="Mood"
            title="Find Your Frequency"
            description="Start with how you feel. Pick a mood and we’ll tune the dial."
          />
          <div className="mt-8">
            <MoodPicker selected={filters.mood} onSelect={setMood} />
          </div>
        </div>
      </section>
    </>
  );
}
