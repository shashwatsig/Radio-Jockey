import "server-only";

import { fetchJson, ttlCache } from "../infra";
import { textQueryFor } from "../taxonomy";
import { ProviderError, type MusicProvider, type Track } from "../types";

const API = "https://api.spotify.com/v1";
const TOKEN_URL = "https://accounts.spotify.com/api/token";
/** Development-mode apps may request at most 10 results per search. */
const MAX_LIMIT = 10;

const id = () => process.env.SPOTIFY_CLIENT_ID?.trim() ?? "";
const secret = () => process.env.SPOTIFY_CLIENT_SECRET?.trim() ?? "";

interface SpotifyTrack {
  id: string;
  name: string;
  duration_ms?: number;
  artists?: { name: string }[];
  album?: { name?: string; images?: { url: string; width?: number }[] };
  external_urls?: { spotify?: string };
}

/** Client-credentials token, cached until shortly before it expires. */
async function token(): Promise<string> {
  return ttlCache("spotify:token", 3000, async () => {
    const basic = Buffer.from(`${id()}:${secret()}`).toString("base64");
    const res = await fetchJson<{ access_token: string }>(TOKEN_URL, {
      provider: "Spotify",
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    return res.access_token;
  });
}

export function normalizeSpotify(t: SpotifyTrack): Track {
  const images = t.album?.images ?? [];
  return {
    id: `spotify:${t.id}`,
    provider: "spotify",
    providerId: t.id,
    title: t.name,
    artist: t.artists?.map((a) => a.name).join(", ") || "Unknown artist",
    album: t.album?.name || null,
    artwork: (images[1] ?? images[0])?.url ?? null,
    duration: t.duration_ms ? Math.round(t.duration_ms / 1000) : null,
    genres: [],
    // Playback is only ever the official embed. No preview_url, no audio extraction.
    playback: {
      kind: "embed",
      embedUrl: `https://open.spotify.com/embed/track/${t.id}?utm_source=generator&theme=0`,
    },
    sourceUrl: t.external_urls?.spotify ?? `https://open.spotify.com/track/${t.id}`,
    license: null,
    hasLyrics: false,
  };
}

export const spotify: MusicProvider = {
  id: "spotify",
  isEnabled: () => id() !== "" && secret() !== "",
  disabledReason: () => "Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to enable Spotify.",

  async search({ query, genre, mood, limit, cursor }) {
    const q = textQueryFor(query, genre, mood);
    if (!q) return { items: [], nextCursor: null };
    const size = Math.min(limit, MAX_LIMIT);
    const offset = Number(cursor) || 0;
    const qs = new URLSearchParams({
      q,
      type: "track",
      limit: String(size),
      offset: String(offset),
    });
    const data = await fetchJson<{ tracks?: { items: (SpotifyTrack | null)[]; next: string | null } }>(
      `${API}/search?${qs}`,
      { provider: "Spotify", headers: { Authorization: `Bearer ${await token()}` } },
    ).catch((err: unknown) => {
      if (err instanceof ProviderError && err.status === 403) {
        throw new ProviderError(
          "Spotify refused the request (development-mode apps need a Premium owner and allow-listed users)",
          undefined,
          403,
        );
      }
      throw err;
    });
    const raw = data.tracks?.items ?? [];
    return {
      items: raw.filter((t): t is SpotifyTrack => t !== null).map(normalizeSpotify),
      nextCursor: data.tracks?.next ? String(offset + size) : null,
    };
  },

  // The Web API no longer offers a browse/top-tracks endpoint for new apps.
  async trending() {
    return { items: [], nextCursor: null };
  },
};
