"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";

import { BackgroundPaths } from "@/components/ui/background-paths";
import { SectionHeading } from "@/components/site/section-heading";
import { SearchBar } from "@/components/explore/search-bar";
import { GenreGrid } from "@/components/explore/genre-grid";
import { FEATURED_COUNT, FeaturedSection } from "@/components/explore/featured-section";
import { TrendingSection } from "@/components/explore/trending-section";
import { MoodPicker } from "@/components/explore/mood-picker";
import { ResultsSection } from "@/components/explore/results-section";
import type { GenreId, MoodId } from "@/data/music";
import { filtersFromParams, type Filters, type Suggestion } from "@/lib/search";
import { useMusicFeed } from "@/lib/music/use-music-feed";

/** Typing waits this long before searching (providers have API quotas). */
const SEARCH_DEBOUNCE_MS = 600;

const container = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";

export function ExploreClient() {
  const params = useSearchParams();
  const initial = React.useMemo(() => filtersFromParams(params), [params]);
  // `filters` follows every keystroke; `committed` is what is actually searched.
  const [filters, setFilters] = React.useState<Filters>(initial);
  const [committed, setCommitted] = React.useState<Filters>(initial);
  const resultsRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (filters.query === committed.query) return;
    const timer = setTimeout(
      () => setCommitted((c) => ({ ...c, query: filters.query })),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [filters.query, committed.query]);

  const isActive =
    committed.query.trim() !== "" || committed.genre !== null || committed.mood !== null;
  const searchFeed = useMusicFeed(isActive ? { mode: "search", query: committed } : null);
  const trendingFeed = useMusicFeed(isActive ? null : { mode: "trending" });
  const featuredIds = React.useMemo(
    () =>
      new Set(
        trendingFeed.items
          .filter((t) => t.playback.kind !== "unavailable")
          .slice(0, FEATURED_COUNT)
          .map((t) => t.id),
      ),
    [trendingFeed.items],
  );

  /** Applies a filter change to both the input and the search immediately. */
  function apply(next: Filters) {
    setFilters(next);
    setCommitted(next);
  }

  function scrollToResults() {
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  const setQuery = (query: string) => setFilters((f) => ({ ...f, query }));

  function setGenre(genre: GenreId | null) {
    apply({ ...filters, genre });
    if (genre) scrollToResults();
  }

  function setMood(mood: MoodId | null) {
    apply({ ...filters, mood });
    if (mood) scrollToResults();
  }

  function pickSuggestion(s: Suggestion) {
    if (s.genreId) apply({ ...filters, genre: s.genreId, query: "" });
    else apply({ ...filters, query: s.value });
  }

  const clearAll = () => apply({ query: "", genre: null, mood: null });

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
            <SearchBar
              query={filters.query}
              onQueryChange={setQuery}
              onPick={pickSuggestion}
              onSubmit={() => setCommitted(filters)}
            />
          </div>
        </section>
      </BackgroundPaths>

      <div className={container}>
        <div ref={resultsRef} className="scroll-mt-24">
          {isActive && (
            <ResultsSection
              feed={searchFeed}
              filters={committed}
              onClearQuery={() => apply({ ...filters, query: "" })}
              onClearGenre={() => setGenre(null)}
              onClearMood={() => setMood(null)}
              onClearAll={clearAll}
              onQuickGenre={(g) => apply({ query: "", genre: g, mood: null })}
            />
          )}
        </div>

        <section aria-labelledby="genres-heading" className="py-12 sm:py-16">
          <SectionHeading
            id="genres-heading"
            eyebrow="Discover"
            title="Browse by genre"
            description="Pick a genre to tune into YouTube Music."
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
                description="Top music picks playing right now on YouTube Music."
              />
              <div className="mt-8">
                <FeaturedSection items={trendingFeed.items} />
              </div>
            </section>

            <section aria-labelledby="trending-heading" className="py-12 sm:py-16">
              <SectionHeading
                id="trending-heading"
                eyebrow="Charts"
                title="Trending on YouTube Music"
                description="What listeners are tuning into right now."
              />
              <div className="mt-8">
                <TrendingSection feed={trendingFeed} exclude={featuredIds} />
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
