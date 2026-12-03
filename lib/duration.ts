"use client";

import { useEffect, useSyncExternalStore } from "react";

import type { Track } from "@/data/music";

/** Formats seconds as m:ss, or a placeholder when unknown. */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) {
    return "–:––";
  }
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = String(total % 60).padStart(2, "0");
  return `${m}:${s}`;
}

/* Durations discovered from audio metadata, cached per audio URL. */
const cache = new Map<string, number>();
const requested = new Set<string>();
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function load(url: string) {
  if (requested.has(url)) return;
  requested.add(url);
  const probe = new Audio();
  probe.preload = "metadata";
  probe.onloadedmetadata = () => {
    if (Number.isFinite(probe.duration)) {
      cache.set(url, probe.duration);
      listeners.forEach((l) => l());
    }
    probe.removeAttribute("src");
  };
  probe.onerror = () => {
    probe.removeAttribute("src");
  };
  probe.src = url;
}

/**
 * Returns the track's duration: the catalogue value if present, otherwise the
 * length read from the audio file's metadata (once, then cached).
 */
export function useTrackDuration(track: Track): number | null {
  const discovered = useSyncExternalStore(
    subscribe,
    () => cache.get(track.audioUrl) ?? null,
    () => null,
  );

  useEffect(() => {
    if (track.duration === undefined) load(track.audioUrl);
  }, [track.audioUrl, track.duration]);

  return track.duration ?? discovered;
}
