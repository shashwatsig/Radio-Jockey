"use client";

import { usePathname, useRouter } from "next/navigation";
import { Info } from "lucide-react";

import { Artwork } from "@/components/music/artwork";
import { FavoriteButton } from "@/components/music/favorite-button";
import { PlayButton } from "@/components/music/play-button";
import { usePlayer, usePlayerActions } from "@/components/providers/music-provider";
import type { GenreId } from "@/data/music";
import { formatDuration } from "@/lib/duration";
import type { Track } from "@/lib/music/types";

type TrackCardProps = {
  track: Track;
  /** The list this card belongs to; becomes the play queue. */
  queue?: Track[];
  /** Explicit genre filter context, when browsing a genre. */
  genre?: GenreId | null;
  /** Optional chart position, shown as a small badge. */
  rank?: number;
};

export function TrackCard({ track, queue, genre, rank }: TrackCardProps) {
  const pathname = usePathname();
  const router = useRouter();
  const player = usePlayer();
  const { playTrack, togglePlay } = usePlayerActions();
  const unavailable = track.playback.kind === "unavailable";

  function openOnRadio() {
    if (unavailable) return;
    const isCurrent = player.track?.id === track.id;
    if (!isCurrent || player.error !== null) {
      playTrack(track, queue, { genre });
    } else if (!player.isPlaying) {
      togglePlay();
    }
    if (!pathname.startsWith("/radio")) {
      router.push("/radio");
    }
  }

  const duration = formatDuration(track.duration);

  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-transparent bg-transparent p-2 transition-all duration-300 hover:border-white/[0.07] hover:bg-white/[0.04] focus-within:border-white/[0.08] focus-within:bg-white/[0.04]">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-ink-2">
        {unavailable ? (
          <Artwork
            track={track}
            sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"
            className="transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <button
            type="button"
            onClick={openOnRadio}
            aria-label={`Play ${track.title} by ${track.artist} on Radio`}
            className="relative block size-full cursor-pointer text-left outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <Artwork
              track={track}
              sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"
              className="transition-transform duration-500 group-hover:scale-105"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20 opacity-70 transition-opacity duration-300 group-hover:opacity-100"
            />
          </button>
        )}

        {rank !== undefined && (
          <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-md bg-black/65 px-2 py-0.5 text-[11px] font-semibold tabular-nums tracking-wider text-cream/95 backdrop-blur-sm">
            {String(rank).padStart(2, "0")}
          </span>
        )}

        <FavoriteButton
          track={track}
          className="absolute right-2 top-2 bg-black/55 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 sm:aria-[pressed=true]:opacity-100"
        />

        <PlayButton
          track={track}
          queue={queue}
          genre={genre}
          className="absolute bottom-2.5 right-2.5 translate-y-0 opacity-100 sm:translate-y-1.5 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:focus-visible:translate-y-0 sm:focus-visible:opacity-100"
        />

        {unavailable && (
          <span className="absolute inset-x-2 bottom-2 flex items-center gap-1.5 rounded-lg bg-ink/85 px-2 py-1.5 text-[11px] leading-tight text-mute backdrop-blur">
            <Info className="size-3.5 shrink-0 text-amber" aria-hidden="true" />
            Not playable here
          </span>
        )}
      </div>

      {unavailable ? (
        <div className="mt-2.5 min-w-0 flex-1 px-0.5">
          <h3 className="truncate text-[15px] font-semibold leading-snug text-cream">
            {track.title}
          </h3>
          <p className="mt-0.5 truncate text-xs text-mute">
            {track.artist}
            {duration && duration !== "—" ? ` · ${duration}` : ""}
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={openOnRadio}
          className="mt-2.5 block w-full min-w-0 flex-1 cursor-pointer rounded px-0.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <h3 className="truncate text-[15px] font-semibold leading-snug text-cream transition-colors group-hover:text-amber">
            {track.title}
          </h3>
          <p className="mt-0.5 truncate text-xs text-mute">
            {track.artist}
            {duration && duration !== "—" ? ` · ${duration}` : ""}
          </p>
        </button>
      )}
    </article>
  );
}
