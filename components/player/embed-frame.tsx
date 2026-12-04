"use client";

import * as React from "react";

import { usePlayerActions } from "@/components/providers/music-provider";
import type { Track } from "@/lib/music/types";

/* Minimal typings for the YouTube IFrame Player API. */
interface YTPlayer {
  loadVideoById(id: string): void;
  playVideo(): void;
  pauseVideo(): void;
  getPlayerState(): number;
  destroy(): void;
}
interface YTNamespace {
  Player: new (
    el: HTMLElement,
    opts: {
      host: string;
      videoId: string;
      playerVars: Record<string, number>;
      events: {
        onReady: () => void;
        onStateChange: (e: { data: number }) => void;
        onError: () => void;
      };
    },
  ) => YTPlayer;
}
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytReady: Promise<YTNamespace> | null = null;
function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  ytReady ??= new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT as YTNamespace);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      ytReady = null;
      reject(new Error("YouTube player failed to load"));
    };
    document.head.appendChild(script);
  });
  return ytReady;
}

const YT_ENDED = 0;
const YT_PLAYING = 1;
const YT_PAUSED = 2;

/** Official YouTube player. Reports state so the shared queue can advance. */
function YouTubeFrame({ track }: { track: Track }) {
  const { embed } = usePlayerActions();
  const hostRef = React.useRef<HTMLDivElement>(null);
  const playerRef = React.useRef<YTPlayer | null>(null);
  const embedRef = React.useRef(embed);
  const videoId = track.providerId;
  const videoIdRef = React.useRef(videoId);
  React.useEffect(() => {
    embedRef.current = embed;
    videoIdRef.current = videoId;
  });

  // Create the player once; later tracks reuse it via loadVideoById.
  React.useEffect(() => {
    let cancelled = false;
    let player: YTPlayer | null = null;
    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !hostRef.current) return;
        // YT replaces the target element, so give it a throwaway child.
        const target = document.createElement("div");
        hostRef.current.replaceChildren(target);
        player = new YT.Player(target, {
          host: "https://www.youtube-nocookie.com",
          videoId: videoIdRef.current,
          playerVars: { autoplay: 1, rel: 0, playsinline: 1 },
          events: {
            onReady: () => {
              playerRef.current = player;
              embedRef.current.register({
                toggle: () =>
                  player?.getPlayerState() === YT_PLAYING ? player.pauseVideo() : player?.playVideo(),
              });
            },
            onStateChange: ({ data }) => {
              if (data === YT_PLAYING) embedRef.current.setPlaying(true);
              else if (data === YT_PAUSED) embedRef.current.setPlaying(false);
              else if (data === YT_ENDED) embedRef.current.ended();
            },
            // Removed / region-blocked / embedding disabled: move on.
            onError: () => embedRef.current.ended(),
          },
        });
      })
      .catch(() => embedRef.current.setPlaying(false));
    return () => {
      cancelled = true;
      embedRef.current.register(null);
      playerRef.current = null;
      player?.destroy();
    };
  }, []);

  React.useEffect(() => {
    playerRef.current?.loadVideoById(videoId);
  }, [videoId]);

  return <div ref={hostRef} className="size-full [&>iframe]:size-full" />;
}

/** Spotify's official embed. Plays inside its own iframe; we only host it. */
function SpotifyFrame({ track }: { track: Track }) {
  if (track.playback.kind !== "embed") return null;
  return (
    <iframe
      key={track.id}
      title={`Spotify player: ${track.title}`}
      src={track.playback.embedUrl}
      width="100%"
      height="152"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      loading="lazy"
      className="block rounded-xl border-0"
    />
  );
}

export function EmbedFrame({ track }: { track: Track }) {
  return track.provider === "youtube" ? (
    <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
      <YouTubeFrame track={track} />
    </div>
  ) : (
    <SpotifyFrame track={track} />
  );
}
