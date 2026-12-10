"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Loader2, Pause, Play, SkipBack, SkipForward } from "lucide-react";

import { Artwork } from "@/components/music/artwork";
import { EmbedFrame } from "@/components/player/embed-frame";
import {
  usePlayer,
  usePlayerActions,
  usePlayerTime,
} from "@/components/providers/music-provider";
import { formatDuration } from "@/lib/duration";
import { providerMeta } from "@/lib/music/types";

function Progress() {
  const { track } = usePlayer();
  const { seek } = usePlayerActions();
  const { currentTime, duration } = usePlayerTime();
  if (!track) return null;
  const max = duration || track.duration || 0;
  return (
    <div className="mt-1 flex items-center gap-2 text-xs tabular-nums text-mute">
      <span>{formatDuration(currentTime)}</span>
      <input
        type="range"
        aria-label="Seek"
        min={0}
        max={max || 1}
        step={1}
        value={Math.min(currentTime, max || 1)}
        disabled={!max}
        onChange={(e) => seek(Number(e.target.value))}
        className="h-1 min-w-0 flex-1 cursor-pointer accent-amber"
      />
      <span>{formatDuration(max || null)}</span>
    </div>
  );
}

/**
 * Persistent bottom player. Keeps YouTube's audio-only iframe mounted across
 * routes without rendering a video card, and continues playing on pages other
 * than /radio.
 */
export function MiniPlayer() {
  const pathname = usePathname();
  const {
    track,
    hasStarted,
    activeGenre,
    isPlaying,
    isBuffering,
    error,
    hasNext,
    hasPrevious,
  } = usePlayer();
  const { togglePlay, next, previous } = usePlayerActions();
  if (!track) return null;

  const onRadio = pathname.startsWith("/radio");

  // Keep YouTube's audio-only player mounted off-screen so audio persists across routes.
  const youtubeAudioHost = (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed -left-[9999px] bottom-0 size-[200px] overflow-hidden opacity-0"
    >
      <EmbedFrame track={track} autoplay={hasStarted} />
    </div>
  );

  // On /radio the vintage cabinet's own controls replace the bottom bar.
  if (onRadio) {
    return youtubeAudioHost;
  }

  return (
    <>
      {youtubeAudioHost}
      {/* Reserve room so the fixed player never covers page content. */}
      <div aria-hidden="true" className="h-28" />
      <div
        role="region"
        aria-label="Now playing"
        className="fixed inset-x-0 bottom-0 z-40 px-2 pb-2 sm:px-4 sm:pb-4"
      >
        <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-gold/25 bg-ink-2/95 shadow-[0_-10px_50px_-12px_rgba(0,0,0,0.9)] backdrop-blur">
          <div className="flex items-center gap-3 p-3">
            <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-walnut">
              <Artwork track={track} sizes="48px" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-semibold text-cream">
                {track.title}
              </p>
              <p className="truncate text-xs text-mute">
                {track.artist}
                {activeGenre ? ` · ${activeGenre}` : ""} ·{" "}
                <span className="text-gold">
                  {providerMeta[track.provider].playbackLabel}
                </span>
              </p>
              {error && (
                <p role="alert" className="mt-0.5 truncate text-xs text-amber">
                  {error}
                </p>
              )}
              <Progress />
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous track"
                onClick={previous}
                disabled={!hasPrevious}
                className="inline-flex size-9 items-center justify-center rounded-full text-cream outline-none transition-colors hover:bg-gold/15 focus-visible:ring-2 focus-visible:ring-gold disabled:opacity-40"
              >
                <SkipBack className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={isPlaying ? "Pause" : "Play"}
                onClick={togglePlay}
                className="inline-flex size-11 items-center justify-center rounded-full bg-gradient-to-b from-amber to-gold text-ink shadow-[0_0_22px_-4px_rgba(255,157,50,0.7)] outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-cream"
              >
                {isBuffering ? (
                  <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                ) : isPlaying ? (
                  <Pause className="size-5 fill-ink" aria-hidden="true" />
                ) : (
                  <Play
                    className="size-5 translate-x-px fill-ink"
                    aria-hidden="true"
                  />
                )}
              </button>
              <button
                type="button"
                aria-label="Next track"
                onClick={next}
                disabled={!hasNext}
                className="inline-flex size-9 items-center justify-center rounded-full text-cream outline-none transition-colors hover:bg-gold/15 focus-visible:ring-2 focus-visible:ring-gold disabled:opacity-40"
              >
                <SkipForward className="size-4" aria-hidden="true" />
              </button>
            </div>

            <Link
              href="/radio"
              className="hidden shrink-0 rounded-full border border-gold/30 px-3 py-1.5 text-xs text-gold outline-none transition-colors hover:bg-gold/10 focus-visible:ring-2 focus-visible:ring-gold sm:inline-block"
            >
              Open radio
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
