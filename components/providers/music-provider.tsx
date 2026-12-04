"use client";

import * as React from "react";

import type { Track } from "@/lib/music/types";
import { readStorage, useStorageValue, writeStorage } from "@/lib/local-store";

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */

// v2 stores whole track snapshots (provider tracks can't be looked up by id
// later). The v1 id-only keys referred to the removed fictional catalogue.
const FAVORITES_KEY = "radio-jockey:favorites-v2";
const LAST_TRACK_KEY = "radio-jockey:last-track-v2";

function isTrack(v: unknown): v is Track {
  if (typeof v !== "object" || v === null) return false;
  const t = v as Partial<Track>;
  return (
    typeof t.id === "string" &&
    typeof t.title === "string" &&
    typeof t.artist === "string" &&
    typeof t.provider === "string" &&
    typeof t.playback === "object" &&
    t.playback !== null
  );
}

function parseTracks(raw: string | null): Track[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isTrack) : [];
  } catch {
    return [];
  }
}

function parseTrack(raw: string | null): Track | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isTrack(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Contexts                                                            */
/* ------------------------------------------------------------------ */

export const isPlayable = (t: Track) => t.playback.kind !== "unavailable";

export interface EmbedControls {
  toggle: () => void;
}

interface PlayerState {
  /** The loaded track (may be a remembered one that hasn't been started yet). */
  track: Track | null;
  queue: Track[];
  isPlaying: boolean;
  isBuffering: boolean;
  /** Human-readable playback problem for the current track. */
  error: string | null;
  volume: number;
  muted: boolean;
  hasNext: boolean;
  hasPrevious: boolean;
}

interface PlayerActions {
  /** Plays a track; `queue` (usually the list it came from) enables next/previous. */
  playTrack: (track: Track, queue?: Track[]) => void;
  togglePlay: () => void;
  next: () => void;
  previous: () => void;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  /** Used by embedded players to take part in the shared queue. */
  embed: {
    register: (controls: EmbedControls | null) => void;
    setPlaying: (playing: boolean) => void;
    ended: () => void;
  };
}

interface FavoritesValue {
  favorites: Track[];
  isFavorite: (trackId: string) => boolean;
  toggleFavorite: (track: Track) => void;
}

const PlayerStateContext = React.createContext<PlayerState | null>(null);
const PlayerActionsContext = React.createContext<PlayerActions | null>(null);
const PlayerTimeContext = React.createContext<{ currentTime: number; duration: number }>({
  currentTime: 0,
  duration: 0,
});
const FavoritesContext = React.createContext<FavoritesValue | null>(null);

function need<T>(ctx: T | null, name: string): T {
  if (!ctx) throw new Error(`${name} must be used inside <MusicProvider>`);
  return ctx;
}

export const usePlayer = () => need(React.useContext(PlayerStateContext), "usePlayer");
export const usePlayerActions = () => need(React.useContext(PlayerActionsContext), "usePlayerActions");
/** Changes several times a second: use it only in progress bars and lyrics. */
export const usePlayerTime = () => React.useContext(PlayerTimeContext);
export const useFavorites = () => need(React.useContext(FavoritesContext), "useFavorites");

/* ------------------------------------------------------------------ */
/* Provider                                                            */
/* ------------------------------------------------------------------ */

interface Core {
  track: Track | null;
  queue: Track[];
  index: number;
  isPlaying: boolean;
  isBuffering: boolean;
  error: string | null;
  volume: number;
  muted: boolean;
}

const INITIAL: Core = {
  track: null,
  queue: [],
  index: -1,
  isPlaying: false,
  isBuffering: false,
  error: null,
  volume: 0.8,
  muted: false,
};

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const embedRef = React.useRef<EmbedControls | null>(null);
  const [core, setCore] = React.useState<Core>(INITIAL);
  const [time, setTime] = React.useState({ currentTime: 0, duration: 0 });
  const coreRef = React.useRef(core);
  React.useEffect(() => {
    coreRef.current = core;
  });

  const favoritesRaw = useStorageValue(FAVORITES_KEY);
  const lastRaw = useStorageValue(LAST_TRACK_KEY);
  const favorites = React.useMemo(() => parseTracks(favoritesRaw), [favoritesRaw]);
  const remembered = React.useMemo(() => parseTrack(lastRaw), [lastRaw]);

  /* ---- starting a track ---- */

  const fail = React.useCallback((message: string) => {
    setCore((c) => ({ ...c, isPlaying: false, isBuffering: false, error: message }));
  }, []);

  const start = React.useCallback(
    (track: Track, queue: Track[], index: number) => {
      const audio = audioRef.current;
      setTime({ currentTime: 0, duration: track.duration ?? 0 });
      writeStorage(LAST_TRACK_KEY, JSON.stringify(track));
      const base = { track, queue, index, error: null };

      if (track.playback.kind === "stream" && audio) {
        embedRef.current = null;
        setCore((c) => ({ ...c, ...base, isPlaying: false, isBuffering: true }));
        // Keep the element in step with the volume knob from the very first track.
        audio.volume = coreRef.current.volume;
        audio.muted = coreRef.current.muted;
        audio.src = track.playback.url;
        audio.play().catch((err: unknown) => {
          // AbortError = another track was started before this one loaded.
          if (err instanceof DOMException && err.name === "AbortError") return;
          fail(
            err instanceof DOMException && err.name === "NotAllowedError"
              ? "The browser blocked autoplay. Press play to start the track."
              : "This stream couldn't be loaded. Try another track.",
          );
        });
      } else if (track.playback.kind === "embed") {
        audio?.pause();
        audio?.removeAttribute("src");
        audio?.load();
        // The embedded player reports its own state once it loads.
        setCore((c) => ({ ...c, ...base, isPlaying: false, isBuffering: true }));
      } else {
        audio?.pause();
        setCore((c) => ({
          ...c,
          ...base,
          isPlaying: false,
          isBuffering: false,
          error:
            track.playback.kind === "unavailable"
              ? track.playback.reason
              : "This track can't be played here.",
        }));
      }

      if ("mediaSession" in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: track.artist,
          album: track.album ?? undefined,
          artwork: track.artwork ? [{ src: track.artwork }] : [],
        });
      }
    },
    [fail],
  );

  const playTrack = React.useCallback(
    (track: Track, queue?: Track[]) => {
      const list = queue?.some((t) => t.id === track.id) ? queue : [track];
      start(track, list, list.findIndex((t) => t.id === track.id));
    },
    [start],
  );

  const step = React.useCallback(
    (direction: 1 | -1): boolean => {
      const { queue, index } = coreRef.current;
      for (let i = index + direction; i >= 0 && i < queue.length; i += direction) {
        if (isPlayable(queue[i])) {
          start(queue[i], queue, i);
          return true;
        }
      }
      return false;
    },
    [start],
  );

  const next = React.useCallback(() => {
    if (!step(1)) setCore((c) => ({ ...c, isPlaying: false }));
  }, [step]);

  const previous = React.useCallback(() => {
    const audio = audioRef.current;
    // Like a CD player: past the first seconds, "previous" restarts the track.
    if (audio && coreRef.current.track?.playback.kind === "stream" && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    step(-1);
  }, [step]);

  const togglePlay = React.useCallback(() => {
    const { track } = coreRef.current;
    const audio = audioRef.current;
    if (!track) return;
    if (track.playback.kind === "embed") {
      embedRef.current?.toggle();
    } else if (track.playback.kind === "stream" && audio) {
      if (!audio.src) {
        // A remembered track that was never started in this visit.
        const { queue, index } = coreRef.current;
        start(track, queue.length ? queue : [track], Math.max(index, 0));
      } else if (audio.paused) {
        audio.play().catch(() => fail("Couldn't resume playback."));
      } else {
        audio.pause();
      }
    }
  }, [fail, start]);

  const seek = React.useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || coreRef.current.track?.playback.kind !== "stream") return;
    audio.currentTime = Math.max(0, seconds);
    setTime((t) => ({ ...t, currentTime: audio.currentTime }));
  }, []);

  const setVolume = React.useCallback((volume: number) => {
    const v = Math.min(1, Math.max(0, volume));
    if (audioRef.current) audioRef.current.volume = v;
    setCore((c) => ({ ...c, volume: v, muted: v === 0 ? c.muted : false }));
  }, []);

  const toggleMute = React.useCallback(() => {
    setCore((c) => {
      if (audioRef.current) audioRef.current.muted = !c.muted;
      return { ...c, muted: !c.muted };
    });
  }, []);

  const embed = React.useMemo<PlayerActions["embed"]>(
    () => ({
      register: (controls) => {
        embedRef.current = controls;
      },
      setPlaying: (playing) =>
        setCore((c) => ({ ...c, isPlaying: playing, isBuffering: false, error: null })),
      ended: () => next(),
    }),
    [next],
  );

  /* ---- Media Session hardware / lock-screen keys ---- */
  React.useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    ms.setActionHandler("play", togglePlay);
    ms.setActionHandler("pause", togglePlay);
    ms.setActionHandler("nexttrack", next);
    ms.setActionHandler("previoustrack", previous);
    return () => {
      for (const a of ["play", "pause", "nexttrack", "previoustrack"] as const) {
        ms.setActionHandler(a, null);
      }
    };
  }, [togglePlay, next, previous]);

  /* ---- favorites ---- */

  const toggleFavorite = React.useCallback((track: Track) => {
    // Read fresh so rapid toggles and other tabs never clobber each other.
    const current = parseTracks(readStorage(FAVORITES_KEY));
    const next = current.some((t) => t.id === track.id)
      ? current.filter((t) => t.id !== track.id)
      : [track, ...current];
    writeStorage(FAVORITES_KEY, JSON.stringify(next));
  }, []);

  /* ---- context values ---- */

  const track = core.track ?? remembered;
  const playerState = React.useMemo<PlayerState>(() => {
    const hasPlayable = (from: number, dir: 1 | -1) => {
      for (let i = from; i >= 0 && i < core.queue.length; i += dir) {
        if (isPlayable(core.queue[i])) return true;
      }
      return false;
    };
    return {
      track,
      queue: core.queue,
      isPlaying: core.isPlaying,
      isBuffering: core.isBuffering,
      error: core.error,
      volume: core.volume,
      muted: core.muted,
      hasNext: hasPlayable(core.index + 1, 1),
      hasPrevious: hasPlayable(core.index - 1, -1),
    };
  }, [core, track]);

  const actions = React.useMemo<PlayerActions>(
    () => ({ playTrack, togglePlay, next, previous, seek, setVolume, toggleMute, embed }),
    [playTrack, togglePlay, next, previous, seek, setVolume, toggleMute, embed],
  );

  const favoritesValue = React.useMemo<FavoritesValue>(() => {
    const ids = new Set(favorites.map((t) => t.id));
    return { favorites, isFavorite: (id) => ids.has(id), toggleFavorite };
  }, [favorites, toggleFavorite]);

  return (
    <PlayerStateContext.Provider value={playerState}>
      <PlayerActionsContext.Provider value={actions}>
        <PlayerTimeContext.Provider value={time}>
          <FavoritesContext.Provider value={favoritesValue}>
            {children}
            {/* One persistent audio element: playback survives page navigation. */}
            <audio
              ref={audioRef}
              preload="none"
              onPlay={() => setCore((c) => ({ ...c, isPlaying: true, error: null }))}
              onPlaying={() => setCore((c) => ({ ...c, isPlaying: true, isBuffering: false }))}
              onPause={() => setCore((c) => ({ ...c, isPlaying: false }))}
              onWaiting={() => setCore((c) => ({ ...c, isBuffering: true }))}
              onTimeUpdate={(e) => {
                // Read before queueing the update: currentTarget is cleared after the handler.
                const currentTime = e.currentTarget.currentTime;
                setTime((t) => ({ ...t, currentTime }));
              }}
              onDurationChange={(e) => {
                const d = e.currentTarget.duration;
                if (Number.isFinite(d)) setTime((t) => ({ ...t, duration: d }));
              }}
              onEnded={next}
              onError={() => {
                if (!audioRef.current?.getAttribute("src")) return;
                fail("This stream couldn't be loaded. Try another track.");
              }}
            />
          </FavoritesContext.Provider>
        </PlayerTimeContext.Provider>
      </PlayerActionsContext.Provider>
    </PlayerStateContext.Provider>
  );
}
