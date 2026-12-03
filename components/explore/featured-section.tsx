"use client";

import { Artwork } from "@/components/music/artwork";
import { FavoriteButton } from "@/components/music/favorite-button";
import { PlayButton } from "@/components/music/play-button";
import { getGenre } from "@/data/categories";
import { featuredTrackIds, getTracksByIds, type Track } from "@/data/music";
import { getStationById } from "@/data/stations";

function FeaturedHero({ track }: { track: Track }) {
  const station = getStationById(track.stationId);
  return (
    <article className="group relative grid overflow-hidden rounded-2xl border border-gold/20 bg-gradient-to-br from-walnut/50 to-ink-2 sm:grid-cols-2 grid-cols-1">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 top-1/2 size-80 -translate-y-1/2 rounded-full bg-amber/20 blur-3xl"
      />
      <div className="relative aspect-square sm:aspect-auto sm:min-h-[22rem]">
        <Artwork track={track} priority sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" />
      </div>
      <div className="relative flex flex-col justify-center gap-4 p-6 sm:p-8">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-amber">
          Editor&rsquo;s pick
        </p>
        <div>
          <h3 className="font-display text-3xl font-semibold leading-tight text-cream sm:text-4xl">
            {track.title}
          </h3>
          <p className="mt-2 text-lg text-mute">{track.artist}</p>
          <p className="mt-1 text-sm text-mute/80">
            from <span className="italic">{track.album}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-gold/30 px-3 py-1 text-gold">
            {getGenre(track.genre).name}
          </span>
          {station && (
            <span className="rounded-full border border-gold/15 px-3 py-1 text-mute">
              {station.name} · {station.frequency} FM
            </span>
          )}
        </div>
        <div className="mt-2 flex items-center gap-3">
          <PlayButton track={track} className="size-14" iconClassName="size-6" />
          <span className="text-sm text-cream">Play now</span>
          <FavoriteButton track={track} className="ml-auto border border-gold/20" />
        </div>
      </div>
    </article>
  );
}

function FeaturedRow({ track }: { track: Track }) {
  return (
    <li className="group flex items-center gap-4 rounded-xl border border-gold/15 bg-ink-2 p-3 transition-all duration-300 hover:border-amber/60 hover:bg-walnut/30 hover:shadow-[0_10px_34px_-16px_rgba(255,157,50,0.5)]">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-walnut sm:size-20">
        <Artwork track={track} sizes="80px" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-display text-base font-semibold text-cream group-hover:text-amber">
          {track.title}
        </h3>
        <p className="truncate text-sm text-mute">{track.artist}</p>
        <p className="mt-0.5 truncate text-xs text-gold">{getGenre(track.genre).name}</p>
      </div>
      <FavoriteButton track={track} />
      <PlayButton track={track} className="size-10" iconClassName="size-4" />
    </li>
  );
}

export function FeaturedSection() {
  const [hero, ...rest] = getTracksByIds(featuredTrackIds);
  if (!hero) return null;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <div className="min-w-0 lg:col-span-3">
        <FeaturedHero track={hero} />
      </div>
      <ul className="flex min-w-0 flex-col gap-3 lg:col-span-2">
        {rest.map((track) => (
          <FeaturedRow key={track.id} track={track} />
        ))}
      </ul>
    </div>
  );
}
