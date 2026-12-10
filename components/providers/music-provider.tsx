"use client";

import * as React from "react";

import type { GenreId } from "@/data/music";
import { readStorage, useStorageValue, writeStorage } from "@/lib/local-store";
import { fetchSearch } from "@/lib/music/client";
import { trackKey } from "@/lib/music/dedupe";
import { resolveTrackGenre, tracksMatchGenre, type TrackGenre } from "@/lib/music/genre";
import type { Cursors, Track } from "@/lib/music/types";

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
    t.provider === "youtube" &&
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
  seek?: (seconds: number) => void;
  setVolume?: (volume: number, muted: boolean) => void;
}

export interface PlayOptions {
  /** Explicit genre selected by the listener (e.g. Explore genre filter). */
  genre?: GenreId | null;
}

interface PlayerState {
  /** The loaded track (may be a remembered one that hasn't been started yet). */
  track: Track | null;
  /** True once the user actively started playback in this visit. */
  hasStarted: boolean;
  /** Active genre the queue is locked to (human-readable label), if known. */
  activeGenre: string | null;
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
  /** Plays a track; `queue` is filtered to match the track's genre and extended automatically. */
  playTrack: (track: Track, queue?: Track[], options?: PlayOptions) => void;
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
    setTime: (currentTime: number, duration: number) => void;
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
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

interface GenreSession {
  id: number;
  genre: TrackGenre | null;
  fallbackQuery: string | null;
  cursors: Cursors;
  hasMore: boolean;
  inFlight: Promise<boolean> | null;
  controller: AbortController | null;
}

function buildGenreQueue(seed: Track, rawQueue: Track[] | undefined, targetGenre: TrackGenre | null): Track[] {
  const source = rawQueue?.length ? rawQueue : [seed];
  const seenIds = new Set<string>();
  const out: Track[] = [];
  const seedArtist = seed.artist.trim().toLowerCase();

  for (const candidate of source) {
    if (seenIds.has(candidate.id)) continue;
    const isSeed = candidate.id === seed.id;
    if (!isSeed) {
      if (!isPlayable(candidate)) continue;
      if (targetGenre) {
        if (!tracksMatchGenre(candidate, targetGenre)) continue;
      } else if (seedArtist && seedArtist !== "unknown artist") {
        // Without a known genre on the seed, only keep same-artist tracks from mixed lists.
        if (candidate.artist.trim().toLowerCase() !== seedArtist) continue;
      } else {
        continue;
      }
    }
    seenIds.add(candidate.id);
    out.push(candidate);
  }

  if (!seenIds.has(seed.id)) {
    out.unshift(seed);
  }
  return out;
}

function filterFetchedForGenre(
  fetched: Track[],
  existing: Track[],
  targetGenre: TrackGenre | null,
): Track[] {
  const existingIds = new Set(existing.map((t) => t.id));
  const existingKeys = new Set(existing.map((t) => trackKey(t)));
  const playable = fetched.filter(
    (t) => isPlayable(t) && !existingIds.has(t.id) && !existingKeys.has(trackKey(t)),
  );
  if (!targetGenre) return playable;

  const strict = playable.filter((t) => tracksMatchGenre(t, targetGenre));
  if (targetGenre.genreId || strict.length > 0) {
    return strict;
  }

  // For free-text genre queries (e.g. "electronic music"), accept untagged results
  // only if they do not conflict with another known genre.
  return playable.filter((t) => {
    const inferred = resolveTrackGenre(t);
    return inferred === null || inferred.key === targetGenre.key;
  });
}

/* ------------------------------------------------------------------ */
/* Provider                                                            */
/* ------------------------------------------------------------------ */

interface Core {
  track: Track | null;
  activeGenre: string | null;
  canFetchMore: boolean;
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
  activeGenre: null,
  canFetchMore: false,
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

  const sessionCounterRef = React.useRef(0);
  const genreSessionRef = React.useRef<GenreSession | null>(null);

  const favoritesRaw = useStorageValue(FAVORITES_KEY);
  const lastRaw = useStorageValue(LAST_TRACK_KEY);
  const favorites = React.useMemo(() => parseTracks(favoritesRaw), [favoritesRaw]);
  const remembered = React.useMemo(() => parseTrack(lastRaw), [lastRaw]);
  const rememberedRef = React.useRef(remembered);

  React.useEffect(() => {
    coreRef.current = core;
    rememberedRef.current = remembered;
  });

  React.useEffect(() => {
    return () => {
      genreSessionRef.current?.controller?.abort();
    };
  }, []);

  /* ---- genre queue replenishment ---- */

  const replenishQueue = React.useCallback((sessionId: number): Promise<boolean> => {
    const session = genreSessionRef.current;
    if (!session || session.id !== sessionId || !session.hasMore) {
      return Promise.resolve(false);
    }
    if (session.inFlight) return session.inFlight;

    const searchQuery = session.genre?.genreId
      ? { query: "", genre: session.genre.genreId, mood: null }
      : session.genre?.query
        ? { query: session.genre.query, genre: null, mood: null }
        : session.fallbackQuery
          ? { query: session.fallbackQuery, genre: null, mood: null }
          : null;

    if (!searchQuery) {
      session.hasMore = false;
      setCore((c) => (c.canFetchMore ? { ...c, canFetchMore: false } : c));
      return Promise.resolve(false);
    }

    const controller = new AbortController();
    session.controller = controller;

    const promise = (async (): Promise<boolean> => {
      let attempts = 0;
      let added = false;

      while (attempts < 2) {
        attempts += 1;
        const active = genreSessionRef.current;
        if (!active || active.id !== sessionId || !active.hasMore) break;

        try {
          const res = await fetchSearch(searchQuery, active.cursors, controller.signal);
          if (genreSessionRef.current?.id !== sessionId) return false;

          const newTracks = filterFetchedForGenre(res.items, coreRef.current.queue, active.genre);
          const nextHasMore = res.hasMore && Object.keys(res.nextCursors).length > 0;
          active.cursors = res.nextCursors;
          active.hasMore = nextHasMore;

          if (newTracks.length > 0) {
            setCore((c) => ({
              ...c,
              queue: [...c.queue, ...newTracks],
              canFetchMore: nextHasMore,
            }));
            added = true;
            break;
          }

          if (!nextHasMore) {
            setCore((c) => (c.canFetchMore ? { ...c, canFetchMore: false } : c));
            break;
          }
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return false;
          if (genreSessionRef.current?.id === sessionId) {
            genreSessionRef.current.hasMore = false;
            setCore((c) => (c.canFetchMore ? { ...c, canFetchMore: false } : c));
          }
          break;
        }
      }

      return added;
    })().finally(() => {
      if (genreSessionRef.current?.id === sessionId) {
        genreSessionRef.current.inFlight = null;
        genreSessionRef.current.controller = null;
      }
    });

    session.inFlight = promise;
    return promise;
  }, []);

  /* ---- starting a track ---- */

  const fail = React.useCallback((message: string) => {
    setCore((c) => ({ ...c, isPlaying: false, isBuffering: false, error: message }));
  }, []);

  const start = React.useCallback(
    (track: Track, queue: Track[], index: number) => {
      const audio = audioRef.current;
      setTime({ currentTime: 0, duration: track.duration ?? 0 });
      writeStorage(LAST_TRACK_KEY, JSON.stringify(track));

      const session = genreSessionRef.current;
      const activeGenre = session?.genre?.label ?? null;
      const canFetchMore = Boolean(session?.hasMore);
      const base = { track, queue, index, activeGenre, canFetchMore, error: null };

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

      // Proactively fetch more songs of this genre when the queue is running low.
      const remaining = queue.slice(index + 1).filter(isPlayable).length;
      if (session && session.hasMore && remaining <= 2) {
        void replenishQueue(session.id);
      }
    },
    [fail, replenishQueue],
  );

  const playTrack = React.useCallback(
    (track: Track, queue?: Track[], options?: PlayOptions) => {
      const sameQueue = queue && queue === coreRef.current.queue && options?.genre === undefined;
      if (sameQueue && genreSessionRef.current) {
        const idx = queue.findIndex((t) => t.id === track.id);
        if (idx >= 0) {
          start(track, queue, idx);
          return;
        }
      }

      genreSessionRef.current?.controller?.abort();

      const targetGenre = resolveTrackGenre(track, options?.genre ?? null);
      const fallbackQuery =
        !targetGenre && track.artist && track.artist !== "Unknown artist"
          ? track.artist
          : null;
      const list = buildGenreQueue(track, queue, targetGenre);

      const sessionId = ++sessionCounterRef.current;
      genreSessionRef.current = {
        id: sessionId,
        genre: targetGenre,
        fallbackQuery,
        cursors: {},
        hasMore: Boolean(targetGenre || fallbackQuery),
        inFlight: null,
        controller: null,
      };

      const idx = list.findIndex((t) => t.id === track.id);
      start(track, list, Math.max(0, idx));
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
    if (step(1)) return;

    const session = genreSessionRef.current;
    if (!session || !session.hasMore) {
      setCore((c) => ({ ...c, isPlaying: false, isBuffering: false }));
      return;
    }

    const sessionId = session.id;
    setCore((c) => ({ ...c, isBuffering: true }));
    void replenishQueue(sessionId).then((added) => {
      if (genreSessionRef.current?.id !== sessionId) return;
      if (added && step(1)) return;
      setCore((c) => ({ ...c, isPlaying: false, isBuffering: false }));
    });
  }, [replenishQueue, step]);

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
    const active = coreRef.current.track ?? rememberedRef.current;
    const audio = audioRef.current;
    if (!active) return;

    if (!coreRef.current.track) {
      playTrack(active);
      return;
    }

    if (active.playback.kind === "embed") {
      embedRef.current?.toggle();
    } else if (active.playback.kind === "stream" && audio) {
      if (!audio.src) {
        const { queue, index } = coreRef.current;
        start(active, queue.length ? queue : [active], Math.max(index, 0));
      } else if (audio.paused) {
        audio.play().catch(() => fail("Couldn't resume playback."));
      } else {
        audio.pause();
      }
    }
  }, [fail, playTrack, start]);

  const seek = React.useCallback((seconds: number) => {
    const target = Math.max(0, seconds);
    const active = coreRef.current.track;
    const audio = audioRef.current;
    if (!active) return;

    if (active.playback.kind === "stream" && audio) {
      audio.currentTime = target;
      setTime((t) => ({ ...t, currentTime: audio.currentTime }));
    } else if (active.playback.kind === "embed" && embedRef.current?.seek) {
      embedRef.current.seek(target);
      setTime((t) => ({ ...t, currentTime: target }));
    }
  }, []);

  const setVolume = React.useCallback((volume: number) => {
    const v = Math.min(1, Math.max(0, volume));
    if (audioRef.current) audioRef.current.volume = v;
    setCore((c) => {
      const muted = v === 0 ? c.muted : false;
      embedRef.current?.setVolume?.(v, muted);
      return { ...c, volume: v, muted };
    });
  }, []);

  const toggleMute = React.useCallback(() => {
    setCore((c) => {
      const muted = !c.muted;
      if (audioRef.current) audioRef.current.muted = muted;
      embedRef.current?.setVolume?.(c.volume, muted);
      return { ...c, muted };
    });
  }, []);

  const embed = React.useMemo<PlayerActions["embed"]>(
    () => ({
      register: (controls) => {
        embedRef.current = controls;
        controls?.setVolume?.(coreRef.current.volume, coreRef.current.muted);
      },
      setPlaying: (playing) =>
        setCore((c) => ({ ...c, isPlaying: playing, isBuffering: false, error: null })),
      setTime: (currentTime, duration) =>
        setTime((t) => ({
          currentTime: Number.isFinite(currentTime) ? currentTime : t.currentTime,
          duration: Number.isFinite(duration) && duration > 0 ? duration : t.duration,
        })),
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
    const nextList = current.some((t) => t.id === track.id)
      ? current.filter((t) => t.id !== track.id)
      : [track, ...current];
    writeStorage(FAVORITES_KEY, JSON.stringify(nextList));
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
    const activeGenre =
      core.activeGenre ?? (track ? (resolveTrackGenre(track)?.label ?? null) : null);

    return {
      track,
      hasStarted: core.track !== null,
      activeGenre,
      queue: core.queue,
      isPlaying: core.isPlaying,
      isBuffering: core.isBuffering,
      error: core.error,
      volume: core.volume,
      muted: core.muted,
      hasNext: hasPlayable(core.index + 1, 1) || core.canFetchMore,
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
