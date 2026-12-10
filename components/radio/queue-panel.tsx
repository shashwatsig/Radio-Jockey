"use client";

import { Info } from "lucide-react";

import { Artwork } from "@/components/music/artwork";
import { ProviderBadge } from "@/components/music/provider-badge";
import { usePlayer, usePlayerActions } from "@/components/providers/music-provider";
import { formatDuration } from "@/lib/duration";
import { cn } from "@/lib/utils";

export function QueuePanel() {
  const { track, activeGenre, queue, isPlaying } = usePlayer();
  const { playTrack } = usePlayerActions();

  if (queue.length <= 1) {
    return (
      <p className="p-6 text-sm text-mute">
        {activeGenre
          ? `Tuned to ${activeGenre} radio. More ${activeGenre} tracks will line up automatically.`
          : "Nothing lined up. Start a song from a list on Explore or Favorites and similar songs will play next."}
      </p>
    );
  }

  return (
    <div>
      {activeGenre && (
        <div className="border-b border-gold/10 px-4 py-2 text-xs uppercase tracking-wider text-gold/80">
          {activeGenre} Radio · Playing same genre only
        </div>
      )}
      <ul className="max-h-80 divide-y divide-gold/10 overflow-y-auto" aria-label="Play queue">
      {queue.map((t) => {
        const current = t.id === track?.id;
        const unavailable = t.playback.kind === "unavailable";
        return (
          <li key={t.id}>
            <button
              type="button"
              disabled={unavailable}
              aria-current={current ? "true" : undefined}
              onClick={() => playTrack(t, queue)}
              className={cn(
                "flex w-full items-center gap-3 px-4 py-2.5 text-left outline-none transition-colors hover:bg-walnut/40 focus-visible:bg-walnut/40 disabled:cursor-not-allowed disabled:opacity-50",
                current && "bg-walnut/50",
              )}
            >
              <span className="relative size-10 shrink-0 overflow-hidden rounded bg-walnut">
                <Artwork track={t} sizes="40px" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate text-sm", current ? "text-amber" : "text-cream")}>
                  {current && isPlaying ? "▶ " : ""}
                  {t.title}
                </span>
                <span className="block truncate text-xs text-mute">
                  {unavailable ? (
                    <span className="inline-flex items-center gap-1">
                      <Info className="size-3 text-amber" aria-hidden="true" /> Not playable here
                    </span>
                  ) : (
                    t.artist
                  )}
                </span>
              </span>
              <ProviderBadge provider={t.provider} />
              <span className="w-10 text-right text-xs tabular-nums text-mute">
                {formatDuration(t.duration)}
              </span>
            </button>
          </li>
        );
      })}
      </ul>
    </div>
  );
}
