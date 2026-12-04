"use client";

import { ExternalLink, Info } from "lucide-react";

import { Artwork } from "@/components/music/artwork";
import { FavoriteButton } from "@/components/music/favorite-button";
import { PlayButton } from "@/components/music/play-button";
import { ProviderBadge } from "@/components/music/provider-badge";
import { formatDuration } from "@/lib/duration";
import type { Track } from "@/lib/music/types";

type TrackCardProps = {
  track: Track;
  /** The list this card belongs to; becomes the play queue. */
  queue?: Track[];
  /** Optional chart position, shown as a small badge. */
  rank?: number;
};

export function TrackCard({ track, queue, rank }: TrackCardProps) {
  const unavailable = track.playback.kind === "unavailable";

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
          queue={queue}
          className="absolute bottom-2 right-2 translate-y-0 opacity-100 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:focus-visible:translate-y-0 sm:focus-visible:opacity-100"
        />
        {unavailable && (
          <span className="absolute inset-x-2 bottom-2 flex items-center gap-1.5 rounded-lg bg-ink/85 px-2 py-1.5 text-[11px] leading-tight text-mute backdrop-blur">
            <Info className="size-3.5 shrink-0 text-amber" aria-hidden="true" />
            Not playable here
          </span>
        )}
      </div>

      <div className="mt-3 min-w-0 flex-1">
        <h3 className="truncate font-display text-base font-semibold text-cream transition-colors group-hover:text-amber">
          {track.title}
        </h3>
        <p className="truncate text-sm text-mute">{track.artist}</p>
        {track.album && <p className="truncate text-xs italic text-mute/70">{track.album}</p>}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
        <ProviderBadge provider={track.provider} />
        <span className="flex items-center gap-2">
          {track.license && (
            <a
              href={track.license.url ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              title={`Licensed ${track.license.name}`}
              className="truncate rounded text-[10px] text-gold/80 underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-gold"
            >
              {track.license.name}
            </a>
          )}
          <span className="tabular-nums text-mute" aria-label="Duration">
            {formatDuration(track.duration)}
          </span>
        </span>
      </div>

      {track.sourceUrl && (
        <a
          href={track.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1 self-start rounded text-[11px] text-mute outline-none transition-colors hover:text-gold focus-visible:ring-2 focus-visible:ring-gold"
        >
          View on {track.provider === "youtube" ? "YouTube" : track.provider[0].toUpperCase() + track.provider.slice(1)}
          <ExternalLink className="size-3" aria-hidden="true" />
        </a>
      )}
    </article>
  );
}
