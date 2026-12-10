"use client";

import * as React from "react";

import { usePlayerActions } from "@/components/providers/music-provider";
import type { Track } from "@/lib/music/types";

/* Minimal typings for the YouTube IFrame Player API. */
interface YTPlayer {
  loadVideoById(id: string): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(volume: number): void;
  mute(): void;
  unMute(): void;
  getCurrentTime(): number;
  getDuration(): number;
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

/**
 * Audio-only YouTube IFrame Player host. Kept off-screen so no video card is
 * shown while playback continues across pages and reports progress/controls.
 */
function YouTubeFrame({ track, autoplay }: { track: Track; autoplay: boolean }) {
  const { embed } = usePlayerActions();
  const hostRef = React.useRef<HTMLDivElement>(null);
  const playerRef = React.useRef<YTPlayer | null>(null);
  const timerRef = React.useRef<number | null>(null);
  const embedRef = React.useRef(embed);
  const videoId = track.providerId;
  const videoIdRef = React.useRef(videoId);
  const autoplayRef = React.useRef(autoplay);

  React.useEffect(() => {
    embedRef.current = embed;
    videoIdRef.current = videoId;
    autoplayRef.current = autoplay;
  });

  // Create the player once; later tracks reuse it via loadVideoById.
  React.useEffect(() => {
    let cancelled = false;
    let player: YTPlayer | null = null;

    const stopPolling = () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };

    const startPolling = () => {
      stopPolling();
      timerRef.current = window.setInterval(() => {
        if (!player) return;
        const current = player.getCurrentTime?.() ?? 0;
        const dur = player.getDuration?.() ?? 0;
        embedRef.current.setTime(current, dur);
      }, 500);
    };

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !hostRef.current) return;
        // YT replaces the target element, so give it a throwaway child.
        const target = document.createElement("div");
        hostRef.current.replaceChildren(target);
        player = new YT.Player(target, {
          host: "https://www.youtube-nocookie.com",
          videoId: videoIdRef.current,
          playerVars: { autoplay: autoplayRef.current ? 1 : 0, rel: 0, playsinline: 1 },
          events: {
            onReady: () => {
              playerRef.current = player;
              embedRef.current.register({
                toggle: () =>
                  player?.getPlayerState() === YT_PLAYING
                    ? player.pauseVideo()
                    : player?.playVideo(),
                seek: (seconds) => player?.seekTo(seconds, true),
                setVolume: (volume, muted) => {
                  if (!player) return;
                  if (muted) player.mute();
                  else player.unMute();
                  player.setVolume(Math.round(volume * 100));
                },
              });
              if (autoplayRef.current) {
                player?.playVideo();
              }
            },
            onStateChange: ({ data }) => {
              if (data === YT_PLAYING) {
                embedRef.current.setPlaying(true);
                if (player) {
                  embedRef.current.setTime(
                    player.getCurrentTime?.() ?? 0,
                    player.getDuration?.() ?? 0,
                  );
                }
                startPolling();
              } else if (data === YT_PAUSED) {
                stopPolling();
                embedRef.current.setPlaying(false);
              } else if (data === YT_ENDED) {
                stopPolling();
                embedRef.current.ended();
              }
            },
            // Removed / region-blocked / embedding disabled: move on.
            onError: () => {
              stopPolling();
              embedRef.current.ended();
            },
          },
        });
      })
      .catch(() => embedRef.current.setPlaying(false));

    return () => {
      cancelled = true;
      stopPolling();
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

export function EmbedFrame({
  track,
  autoplay = true,
}: {
  track: Track;
  autoplay?: boolean;
}) {
  return <YouTubeFrame track={track} autoplay={autoplay} />;
}
