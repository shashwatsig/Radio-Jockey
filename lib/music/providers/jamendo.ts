import "server-only";

import { fetchJson } from "../infra";
import { jamendoTagsFor } from "../taxonomy";
import {
  ProviderError,
  type MusicProvider,
  type ProviderPage,
  type Track,
  type TrackLicense,
} from "../types";

const BASE = "https://api.jamendo.com/v3.0";

interface JamendoTrack {
  id: string;
  name: string;
  duration?: number;
  artist_name?: string;
  album_name?: string;
  album_image?: string;
  image?: string;
  audio?: string;
  shareurl?: string;
  license_ccurl?: string;
  lyrics?: string | null;
  musicinfo?: { tags?: { genres?: string[] } };
}

interface JamendoResponse {
  headers: { status: string; code: number; error_message?: string; results_count?: number };
  results: JamendoTrack[];
}

const clientId = () => process.env.JAMENDO_CLIENT_ID?.trim() ?? "";

/** "http://creativecommons.org/licenses/by-nc-sa/3.0/" → "CC BY-NC-SA 3.0" */
export function describeLicense(url: string | undefined): TrackLicense | null {
  if (!url) return null;
  const m = url.match(/licenses\/([a-z-]+)\/([\d.]+)/i);
  const name = m ? `CC ${m[1].toUpperCase()} ${m[2]}` : "Creative Commons";
  return { name, url };
}

export function normalizeJamendo(t: JamendoTrack): Track {
  const audio = t.audio?.trim();
  return {
    id: `jamendo:${t.id}`,
    provider: "jamendo",
    providerId: t.id,
    title: t.name,
    artist: t.artist_name || "Unknown artist",
    album: t.album_name || null,
    artwork: t.image || t.album_image || null,
    duration: typeof t.duration === "number" ? t.duration : null,
    genres: t.musicinfo?.tags?.genres ?? [],
    playback: audio
      ? { kind: "stream", url: audio }
      : { kind: "unavailable", reason: "Jamendo did not provide a stream for this track." },
    sourceUrl: t.shareurl || `https://www.jamendo.com/track/${t.id}`,
    license: describeLicense(t.license_ccurl),
    hasLyrics: typeof t.lyrics === "string" && t.lyrics.trim().length > 0,
  };
}

export async function jamendoRequest(
  path: string,
  params: Record<string, string | number>,
): Promise<JamendoResponse> {
  const qs = new URLSearchParams({
    client_id: clientId(),
    format: "json",
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
  });
  const data = await fetchJson<JamendoResponse>(`${BASE}/${path}/?${qs}`, {
    provider: "Jamendo",
  });
  // Jamendo reports many failures with HTTP 200 and a "failed" header.
  if (data.headers?.status !== "success") {
    const message = data.headers?.error_message || "Jamendo request failed";
    const limited = /limit|quota|too many/i.test(message);
    throw new ProviderError(message, limited ? 60 : undefined);
  }
  return data;
}

async function list(
  extra: Record<string, string | number>,
  limit: number,
  cursor: string | undefined,
): Promise<ProviderPage> {
  const offset = Number(cursor) || 0;
  const data = await jamendoRequest("tracks", {
    limit,
    offset,
    imagesize: 400,
    audioformat: "mp32",
    include: "musicinfo+lyrics",
    audiodlformat: "mp32",
    ...extra,
  });
  const items = data.results.map(normalizeJamendo);
  return {
    items,
    nextCursor: data.results.length === limit ? String(offset + limit) : null,
  };
}

export const jamendo: MusicProvider = {
  id: "jamendo",
  isEnabled: () => clientId() !== "",
  disabledReason: () => "Set JAMENDO_CLIENT_ID to enable Jamendo.",

  search({ query, genre, mood, limit, cursor }) {
    const tags = jamendoTagsFor(genre, mood);
    const q = query.trim();
    return list(
      {
        ...(q ? { search: q } : { order: "popularity_month" }),
        ...(tags.length ? { fuzzytags: tags.join("+") } : {}),
      },
      limit,
      cursor,
    );
  },

  trending({ limit, cursor }) {
    return list({ order: "popularity_week" }, limit, cursor);
  },
};

/** Fetches a Jamendo track's lyrics text, or null when none are provided. */
export async function fetchJamendoLyrics(id: string): Promise<string | null> {
  const data = await jamendoRequest("tracks", { id, include: "lyrics", limit: 1 });
  const lyrics = data.results[0]?.lyrics;
  return typeof lyrics === "string" && lyrics.trim() ? lyrics : null;
}
