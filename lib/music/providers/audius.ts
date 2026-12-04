import "server-only";

import { fetchJson } from "../infra";
import { genreTaxonomy } from "../taxonomy";
import type { GenreId } from "@/data/music";
import type { MusicProvider, ProviderPage, Track } from "../types";

const BASE = "https://api.audius.co/v1";
const appName = () => process.env.AUDIUS_APP_NAME?.trim() || "RadioJockey";

interface AudiusTrack {
  id: string;
  title: string;
  duration?: number;
  genre?: string;
  permalink?: string;
  is_streamable?: boolean;
  is_unlisted?: boolean;
  access?: { stream?: boolean };
  user?: { name?: string };
  artwork?: Record<string, string> | null;
}

/** Official stream endpoint; it redirects to a CDN node that serves the audio. */
export const audiusStreamUrl = (id: string) =>
  `${BASE}/tracks/${encodeURIComponent(id)}/stream?app_name=${encodeURIComponent(appName())}`;

export function normalizeAudius(t: AudiusTrack): Track | null {
  if (t.is_unlisted) return null;
  // Gated / unstreamable tracks are shown honestly as unavailable, never as playable.
  const playable = t.is_streamable !== false && t.access?.stream !== false;
  return {
    id: `audius:${t.id}`,
    provider: "audius",
    providerId: t.id,
    title: t.title,
    artist: t.user?.name || "Unknown artist",
    album: null,
    artwork: t.artwork?.["480x480"] ?? t.artwork?.["1000x1000"] ?? t.artwork?.["150x150"] ?? null,
    duration: typeof t.duration === "number" ? t.duration : null,
    genres: t.genre ? [t.genre] : [],
    playback: playable
      ? { kind: "stream", url: audiusStreamUrl(t.id) }
      : { kind: "unavailable", reason: "The artist has restricted streaming for this track." },
    sourceUrl: t.permalink ? `https://audius.co${t.permalink}` : null,
    license: null,
    hasLyrics: false,
  };
}

async function list(
  path: string,
  params: Record<string, string>,
  limit: number,
  cursor: string | undefined,
): Promise<ProviderPage> {
  const offset = Number(cursor) || 0;
  const qs = new URLSearchParams({
    ...params,
    limit: String(limit),
    offset: String(offset),
    app_name: appName(),
  });
  const body = await fetchJson<{ data?: AudiusTrack[] }>(`${BASE}${path}?${qs}`, {
    provider: "Audius",
  });
  const raw = body.data ?? [];
  const items = raw.map(normalizeAudius).filter((t): t is Track => t !== null);
  return { items, nextCursor: raw.length === limit ? String(offset + limit) : null };
}

function trendingList(limit: number, cursor: string | undefined, genre: GenreId | null) {
  const g = genre ? genreTaxonomy[genre].audiusGenre : null;
  return list("/tracks/trending", { time: "week", ...(g ? { genre: g } : {}) }, limit, cursor);
}

export const audius: MusicProvider = {
  id: "audius",
  isEnabled: () => true,
  disabledReason: () => "",

  async search({ query, genre, limit, cursor }) {
    const q = query.trim();
    // No text: browse the genre's trending chart (or overall trending).
    if (!q) return trendingList(limit, cursor, genre);
    const page = await list("/tracks/search", { query: q }, limit, cursor);
    const wanted = genre ? genreTaxonomy[genre].audiusGenre : null;
    // The search endpoint has no genre filter, so narrow results ourselves.
    return wanted
      ? { ...page, items: page.items.filter((t) => t.genres.includes(wanted)) }
      : page;
  },

  trending: ({ limit, cursor }) => trendingList(limit, cursor, null),
};
