"use client";

import Link from "next/link";
import { ArrowLeft, Radio } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Artwork } from "@/components/music/artwork";
import { FavoriteButton } from "@/components/music/favorite-button";
import { useMusic } from "@/components/providers/music-provider";
import { getGenre, getMood } from "@/data/categories";
import { getStationById } from "@/data/stations";

export function RadioView() {
  const { selectedTrack } = useMusic();

  if (!selectedTrack) {
    return (
      <section className="mx-auto flex min-h-[80vh] max-w-xl flex-col items-center justify-center px-4 pt-24 text-center">
        <span className="inline-flex size-16 items-center justify-center rounded-full bg-walnut/60 text-amber">
          <Radio className="size-8" aria-hidden="true" />
        </span>
        <h1 className="mt-6 font-display text-4xl font-semibold text-cream">
          The dial is quiet.
        </h1>
        <p className="mt-3 text-mute">
          Choose a song on the Explore page and it will be waiting for you here.
        </p>
        <Button asChild variant="amber" size="lg" className="mt-8">
          <Link href="/explore">Explore Music</Link>
        </Button>
      </section>
    );
  }

  const station = getStationById(selectedTrack.stationId);

  return (
    <section
      aria-labelledby="radio-heading"
      className="mx-auto max-w-5xl px-4 pb-20 pt-28 sm:px-6 lg:px-8"
    >
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link href="/explore">
          <ArrowLeft /> Back to Explore
        </Link>
      </Button>

      <div className="mt-6 grid items-center gap-10 md:grid-cols-2">
        <div className="relative mx-auto aspect-square w-full max-w-md">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 scale-110 rounded-full bg-amber/25 blur-3xl"
          />
          <div className="relative size-full overflow-hidden rounded-2xl border border-gold/30 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
            <Artwork track={selectedTrack} priority sizes="(min-width: 768px) 40vw, 90vw" />
          </div>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-amber">
            Selected track
          </p>
          <h1
            id="radio-heading"
            className="mt-3 font-display text-4xl font-semibold leading-tight text-cream sm:text-5xl"
          >
            {selectedTrack.title}
          </h1>
          <p className="mt-2 text-xl text-mute">{selectedTrack.artist}</p>
          <p className="mt-1 text-sm italic text-mute/80">{selectedTrack.album}</p>

          <div className="mt-5 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full border border-gold/30 px-3 py-1 text-gold">
              {getGenre(selectedTrack.genre).name}
            </span>
            {selectedTrack.mood.map((m) => (
              <span key={m} className="rounded-full border border-gold/15 px-3 py-1 text-mute">
                {getMood(m).name}
              </span>
            ))}
          </div>

          {station && (
            <p className="mt-6 text-sm text-mute">
              Station: <span className="text-cream">{station.name}</span> ·{" "}
              <span className="text-gold">{station.frequency} FM</span>
            </p>
          )}

          <div className="mt-6 flex items-center gap-3">
            <FavoriteButton track={selectedTrack} className="border border-gold/25" />
            <span className="text-sm text-mute">Save to favorites</span>
          </div>

          <p className="mt-8 rounded-xl border border-gold/20 bg-ink-2 p-4 text-sm leading-relaxed text-mute">
            Your track is lined up. The vintage radio player and full audio playback arrive in
            the next phase.
          </p>
        </div>
      </div>
    </section>
  );
}
