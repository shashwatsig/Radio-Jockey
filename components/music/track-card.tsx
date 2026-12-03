"use client";

import { Artwork } from "@/components/music/artwork";
import { FavoriteButton } from "@/components/music/favorite-button";
import { PlayButton } from "@/components/music/play-button";
import { getGenre } from "@/data/categories";
import { formatDuration, useTrackDuration } from "@/lib/duration";
import type { Track } from "@/data/music";

type TrackCardProps = {
  track: Track;
  /** Optional chart position, shown as a small badge. */
  rank?: number;
};

export function TrackCard({ track, rank }: TrackCardProps) {
  const duration = useTrackDuration(track);

  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-gold/15 bg-ink-2 p-3 transition-all duration-300 hover:-translate-y-1 hover:border-amber/60 hover:shadow-[0_14px_44px_-16px_rgba(255,157,50,0.45)] focus-within:border-amber/60">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-walnut">
        <Artwork
          track={track}
          sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"
          className="transition-transform duration-500 group-hover:scale-105"
        />
        {rank !== undefined && (
          <span className="absolute left-2 top-2 rounded-full bg-ink/75 px-2.5 py-1 font-display text-xs font-semibold text-gold backdrop-blur">
            {String(rank).padStart(2, "0")}
          </span>
        )}
        <FavoriteButton track={track} className="absolute right-2 top-2" />
        <PlayButton
          track={track}
          className="absolute bottom-2 right-2 translate-y-0 opacity-100 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:focus-visible:translate-y-0 sm:focus-visible:opacity-100"
        />
      </div>

      <div className="mt-3 min-w-0 flex-1">
        <h3 className="truncate font-display text-base font-semibold text-cream transition-colors group-hover:text-amber">
          {track.title}
        </h3>
        <p className="truncate text-sm text-mute">{track.artist}</p>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
        <span className="truncate rounded-full border border-gold/25 px-2.5 py-1 text-gold">
          {getGenre(track.genre).name}
        </span>
        <span className="tabular-nums text-mute" aria-label="Duration">
          {formatDuration(duration)}
        </span>
      </div>
    </article>
  );
}
