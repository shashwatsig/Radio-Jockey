"use client";

import { Loader2, Pause, Play } from "lucide-react";

import { usePlayer, usePlayerActions } from "@/components/providers/music-provider";
import { cn } from "@/lib/utils";
import type { Track } from "@/lib/music/types";

type PlayButtonProps = {
  track: Track;
  /** The list this track came from, so next/previous follow it. */
  queue?: Track[];
  className?: string;
  iconClassName?: string;
};

/** Plays the track (or toggles it when it is already the current one). */
export function PlayButton({ track, queue, className, iconClassName }: PlayButtonProps) {
  const player = usePlayer();
  const { playTrack, togglePlay } = usePlayerActions();

  if (track.playback.kind === "unavailable") return null;

  const isCurrent = player.track?.id === track.id;
  const playing = isCurrent && player.isPlaying;
  const loading = isCurrent && player.isBuffering && !player.isPlaying;
  const Icon = loading ? Loader2 : playing ? Pause : Play;
  const label = playing ? "Pause" : "Play";

  return (
    <button
      type="button"
      aria-label={`${label} ${track.title} by ${track.artist}`}
      onClick={() => (isCurrent && player.error === null ? togglePlay() : playTrack(track, queue))}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-full bg-gradient-to-b from-amber to-gold text-ink shadow-[0_0_22px_-4px_rgba(255,157,50,0.7)] transition-all outline-none hover:scale-110 hover:shadow-[0_0_30px_-2px_rgba(255,157,50,0.9)] focus-visible:ring-2 focus-visible:ring-cream",
        className,
      )}
    >
      <Icon
        className={cn(
          "size-5 fill-ink",
          loading && "animate-spin fill-none",
          !playing && !loading && "translate-x-px",
          iconClassName,
        )}
        aria-hidden="true"
      />
    </button>
  );
}
