"use client";

import { Play } from "lucide-react";

import { useMusic } from "@/components/providers/music-provider";
import { cn } from "@/lib/utils";
import type { Track } from "@/data/music";

type PlayButtonProps = {
  track: Track;
  className?: string;
  iconClassName?: string;
};

/** Selects the track and opens the radio player experience. */
export function PlayButton({ track, className, iconClassName }: PlayButtonProps) {
  const { selectTrack } = useMusic();

  return (
    <button
      type="button"
      aria-label={`Play ${track.title} by ${track.artist}`}
      onClick={() => selectTrack(track)}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-full bg-gradient-to-b from-amber to-gold text-ink shadow-[0_0_22px_-4px_rgba(255,157,50,0.7)] transition-all outline-none hover:scale-110 hover:shadow-[0_0_30px_-2px_rgba(255,157,50,0.9)] focus-visible:ring-2 focus-visible:ring-cream",
        className,
      )}
    >
      <Play className={cn("size-5 translate-x-px fill-ink", iconClassName)} aria-hidden="true" />
    </button>
  );
}
