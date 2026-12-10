"use client";

import * as React from "react";

import { usePlayerTime } from "@/components/providers/music-provider";
import { fetchLyrics } from "@/lib/music/client";
import type { LyricsResponse, Track } from "@/lib/music/types";
import { cn } from "@/lib/utils";

type Loaded = { id: string; data: LyricsResponse | null; failed: boolean };

/** Fetches authorised lyrics for a track (only called when `track.hasLyrics`). */
function useLyrics(track: Track) {
  const [loaded, setLoaded] = React.useState<Loaded | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    const controller = new AbortController();
    fetchLyrics(track.provider, track.providerId, controller.signal)
      .then((data) => setLoaded({ id: track.id, data, failed: false }))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoaded({ id: track.id, data: null, failed: true });
      });
    return () => controller.abort();
  }, [track.id, track.provider, track.providerId, attempt]);

  const fresh = loaded?.id === track.id ? loaded : null;
  return {
    loading: fresh === null,
    failed: fresh?.failed ?? false,
    data: fresh?.data ?? null,
    retry: () => {
      setLoaded(null);
      setAttempt((n) => n + 1);
    },
  };
}

function SyncedLines({ lines }: { lines: Extract<LyricsResponse, { available: true }>["lines"] }) {
  const { currentTime } = usePlayerTime();
  let active = -1;
  for (let i = 0; i < lines.length; i++) {
    if ((lines[i].time ?? Infinity) <= currentTime) active = i;
    else break;
  }
  const activeRef = React.useRef<HTMLLIElement>(null);
  React.useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [active]);

  return (
    <ol className="space-y-3 py-24">
      {lines.map((line, i) => (
        <li
          key={i}
          ref={i === active ? activeRef : undefined}
          aria-current={i === active ? "true" : undefined}
          className={cn(
            "font-display text-xl transition-all duration-300",
            i === active ? "scale-[1.02] text-amber" : "text-cream/40",
          )}
        >
          {line.text || "♪"}
        </li>
      ))}
    </ol>
  );
}

export function LyricsPanel({ track }: { track: Track }) {
  const { loading, failed, data, retry } = useLyrics(track);

  if (loading) {
    return <p className="p-6 text-sm text-mute">Finding the words…</p>;
  }
  if (failed) {
    return (
      <div className="p-6 text-sm text-mute">
        Lyrics couldn&rsquo;t be loaded right now.{" "}
        <button type="button" onClick={retry} className="text-gold underline underline-offset-2">
          Try again
        </button>
      </div>
    );
  }
  if (!data?.available) return <LyricsUnavailable />;

  return (
    <div className="max-h-80 overflow-y-auto px-6 text-center" tabIndex={0} aria-label="Lyrics">
      {data.synced ? (
        <SyncedLines lines={data.lines} />
      ) : (
        <div className="space-y-1 py-6 font-display text-lg leading-relaxed text-cream/90">
          {data.lines.map((l, i) => (
            <p key={i} className={l.text ? undefined : "h-3"}>
              {l.text}
            </p>
          ))}
        </div>
      )}
      <p className="pb-4 text-xs text-mute">Lyrics provided with the track by {data.source}.</p>
    </div>
  );
}

export function LyricsUnavailable() {
  return (
    <p className="p-6 text-sm text-mute">
      <span className="font-display text-base text-cream">Lyrics unavailable.</span> This track
      doesn&rsquo;t come with lyrics we&rsquo;re allowed to show, so we leave the words to the
      singer.
    </p>
  );
}
