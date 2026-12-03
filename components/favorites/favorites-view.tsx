"use client";

import Link from "next/link";
import { Heart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TrackCard } from "@/components/music/track-card";
import { useMusic } from "@/components/providers/music-provider";
import { getTracksByIds } from "@/data/music";

export function FavoritesView() {
  const { favoriteIds } = useMusic();
  const favorites = getTracksByIds(favoriteIds);

  return (
    <section
      aria-labelledby="favorites-heading"
      className="mx-auto min-h-[80vh] max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8"
    >
      <p className="text-xs font-medium uppercase tracking-[0.3em] text-amber">Favorites</p>
      <h1
        id="favorites-heading"
        className="mt-3 font-display text-4xl font-semibold text-cream sm:text-5xl"
      >
        Your favorites
      </h1>
      <p role="status" className="mt-3 text-mute">
        {favorites.length === 0
          ? "Songs you love will be kept here."
          : `${favorites.length} saved ${favorites.length === 1 ? "song" : "songs"}`}
      </p>

      {favorites.length > 0 ? (
        <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {favorites.map((track) => (
            <li key={track.id}>
              <TrackCard track={track} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-gold/30 bg-ink-2 px-6 py-16 text-center">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-walnut/60 text-amber">
            <Heart className="size-7" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-semibold text-cream">
            No favorites yet
          </h2>
          <p className="mt-2 max-w-sm text-mute">
            Tap the heart on any song and it will appear here.
          </p>
          <Button asChild variant="amber" size="lg" className="mt-6">
            <Link href="/explore">Explore Music</Link>
          </Button>
        </div>
      )}
    </section>
  );
}
