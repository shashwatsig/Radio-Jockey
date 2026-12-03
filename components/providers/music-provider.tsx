"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { getTrackById, type Track } from "@/data/music";
import { readStorage, useStorageValue, writeStorage } from "@/lib/local-store";

const FAVORITES_KEY = "radio-jockey:favorites";
const SELECTED_KEY = "radio-jockey:selected-track";

interface MusicContextValue {
  /** The track the user last chose; the global player (Phase 3) reads this. */
  selectedTrack: Track | null;
  /** Stores the track, then opens the radio player experience at /radio. */
  selectTrack: (track: Track) => void;
  favoriteIds: string[];
  isFavorite: (trackId: string) => boolean;
  toggleFavorite: (trackId: string) => void;
}

const MusicContext = React.createContext<MusicContextValue | null>(null);

function parseIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const favoritesRaw = useStorageValue(FAVORITES_KEY);
  const selectedRaw = useStorageValue(SELECTED_KEY);

  const favoriteIds = React.useMemo(() => parseIds(favoritesRaw), [favoritesRaw]);
  const selectedTrack = React.useMemo(
    () => getTrackById(selectedRaw) ?? null,
    [selectedRaw],
  );

  const selectTrack = React.useCallback(
    (track: Track) => {
      writeStorage(SELECTED_KEY, track.id);
      router.push("/radio");
    },
    [router],
  );

  const toggleFavorite = React.useCallback((trackId: string) => {
    // Read fresh so rapid toggles and other tabs never clobber each other.
    const current = parseIds(readStorage(FAVORITES_KEY));
    const next = current.includes(trackId)
      ? current.filter((id) => id !== trackId)
      : [...current, trackId];
    writeStorage(FAVORITES_KEY, JSON.stringify(next));
  }, []);

  const value = React.useMemo<MusicContextValue>(
    () => ({
      selectedTrack,
      selectTrack,
      favoriteIds,
      isFavorite: (id) => favoriteIds.includes(id),
      toggleFavorite,
    }),
    [selectedTrack, selectTrack, favoriteIds, toggleFavorite],
  );

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic(): MusicContextValue {
  const ctx = React.useContext(MusicContext);
  if (!ctx) throw new Error("useMusic must be used inside <MusicProvider>");
  return ctx;
}
