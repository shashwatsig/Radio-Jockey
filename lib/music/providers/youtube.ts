import "server-only";

import type { GenreId } from "@/data/music";
import { inferGenresFromMetadata } from "../genre";
import { fetchJson, startCooldown } from "../infra";
import { textQueryFor } from "../taxonomy";
import { ProviderError, type MusicProvider, type ProviderPage, type Track } from "../types";

const BASE = "https://www.googleapis.com/youtube/v3";
const MUSIC_CATEGORY = "10";

const apiKey = () => process.env.YOUTUBE_API_KEY?.trim() ?? "";

interface YtThumbs {
  [size: string]: { url: string } | undefined;
}
interface YtSearchItem {
  id: { videoId?: string };
}
interface YtVideo {
  id: string;
  snippet: {
    title: string;
    channelTitle: string;
    tags?: string[];
    thumbnails?: YtThumbs;
  };
  contentDetails?: { duration?: string };
  status?: { embeddable?: boolean; privacyStatus?: string };
}
interface YtList<T> {
  items?: T[];
  nextPageToken?: string;
  error?: { code: number; message: string; errors?: { reason?: string }[] };
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
};
export function decodeEntities(s: string): string {
  return s
    .replace(/&(amp|lt|gt|quot|apos|#39);/g, (m) => ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)));
}

/** ISO-8601 duration ("PT3M12S") → seconds. */
export function parseIsoDuration(iso: string | undefined): number | null {
  const m = iso?.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return null;
  const [, d = "0", h = "0", min = "0", s = "0"] = m;
  return Number(d) * 86400 + Number(h) * 3600 + Number(min) * 60 + Number(s);
}

const NOISE =
  /\s*[([](?:official\s*)?(?:music\s*)?(?:video|audio|lyric(?:s)?(?:\s*video)?|visuali[sz]er|hd|4k|uhd|full\s*(?:video|audio|song)|remaster(?:ed)?(?:\s*\d{4})?)[)\]]\s*/gi;

const PIPE_TAIL = /\s*\|{1,2}\s*[^|]+$/g;

/** "Artist - Title (Official Video) | Label" → { artist, title }. */
export function splitTitle(raw: string, channel: string) {
  const clean = decodeEntities(raw)
    .replace(NOISE, " ")
    .replace(PIPE_TAIL, "")
    .replace(NOISE, " ")
    .replace(/\s+/g, " ")
    .trim();
  const channelName = decodeEntities(channel).replace(/\s*-\s*Topic$/i, "").trim();
  const dash = clean.match(/^(.{1,80}?)\s+[-–—]\s+(.+)$/);
  if (dash) return { artist: dash[1].trim(), title: dash[2].trim() };
  return { artist: channelName || "Unknown artist", title: clean };
}

export function normalizeYoutube(v: YtVideo, forcedGenre: GenreId | null = null): Track | null {
  // Only videos the owner allows to be embedded may be played here.
  if (v.status?.embeddable === false) return null;
  if (v.status?.privacyStatus && v.status.privacyStatus !== "public") return null;

  const duration = parseIsoDuration(v.contentDetails?.duration);
  // Skip YouTube Shorts / ultra-short teasers and unplayable livestreams.
  if (duration !== null && duration < 45) return null;

  const { artist, title } = splitTitle(v.snippet.title, v.snippet.channelTitle);
  const t = v.snippet.thumbnails;
  // Prefer 16:9 thumbnails (maxres/medium) over 4:3 (high/standard) to avoid black letterbox bars.
  const artwork = (t?.maxres ?? t?.medium ?? t?.standard ?? t?.high ?? t?.default)?.url ?? null;

  const inferred = inferGenresFromMetadata([
    ...(v.snippet.tags ?? []),
    v.snippet.title,
    v.snippet.channelTitle,
  ]);
  const genres = forcedGenre
    ? [forcedGenre, ...inferred.filter((g) => g !== forcedGenre)]
    : inferred;

  return {
    id: `youtube:${v.id}`,
    provider: "youtube",
    providerId: v.id,
    title,
    artist,
    album: null,
    artwork,
    duration,
    genres,
    playback: {
      kind: "embed",
      embedUrl: `https://www.youtube-nocookie.com/embed/${v.id}?rel=0&playsinline=1`,
    },
    sourceUrl: `https://www.youtube.com/watch?v=${v.id}`,
    license: null,
    hasLyrics: false,
  };
}

async function call<T>(path: string, params: Record<string, string>): Promise<YtList<T>> {
  const qs = new URLSearchParams({ ...params, key: apiKey() });
  const data = await fetchJson<YtList<T>>(`${BASE}/${path}?${qs}`, {
    provider: "YouTube",
  }).catch((err: unknown) => {
    // YouTube answers quota/key problems with 403 and a JSON body; fetchJson
    // only sees the status, so translate that here.
    if (err instanceof ProviderError && err.status === 403) {
      startCooldown("youtube", 3600);
      throw new ProviderError(
        "YouTube search is unavailable (daily quota reached or key restricted)",
        3600,
        403,
      );
    }
    throw err;
  });
  if (data.error) throw new ProviderError(`YouTube: ${data.error.message}`);
  return data;
}

async function hydrate(ids: string[], genre: GenreId | null = null): Promise<Track[]> {
  if (ids.length === 0) return [];
  // 1 quota unit, and gives duration + embeddable status that search lacks.
  const data = await call<YtVideo>("videos", {
    part: "snippet,contentDetails,status",
    id: ids.join(","),
  });
  const byId = new Map((data.items ?? []).map((v) => [v.id, v]));
  return ids
    .map((id) => byId.get(id))
    .filter((v): v is YtVideo => v !== undefined)
    .map((v) => normalizeYoutube(v, genre))
    .filter((t): t is Track => t !== null);
}

export const youtube: MusicProvider = {
  id: "youtube",
  isEnabled: () => apiKey() !== "",
  disabledReason: () => "Set YOUTUBE_API_KEY to enable YouTube Music.",

  async search({ query, genre, mood, limit, cursor }): Promise<ProviderPage> {
    const q = textQueryFor(query, genre, mood);
    if (!q) return { items: [], nextCursor: null };
    const data = await call<YtSearchItem>("search", {
      part: "id",
      type: "video",
      videoCategoryId: MUSIC_CATEGORY,
      videoEmbeddable: "true",
      safeSearch: "moderate",
      maxResults: String(limit),
      q,
      ...(cursor ? { pageToken: cursor } : {}),
    });
    const ids = (data.items ?? [])
      .map((i) => i.id.videoId)
      .filter((id): id is string => Boolean(id));
    return { items: await hydrate(ids, genre), nextCursor: data.nextPageToken ?? null };
  },

  async trending({ limit, cursor }): Promise<ProviderPage> {
    // chart=mostPopular costs 1 unit regardless of maxResults, so fetch extra
    // candidates and filter out shorts/long compilations for a cleaner YT Music chart.
    const data = await call<YtVideo>("videos", {
      part: "snippet,contentDetails,status",
      chart: "mostPopular",
      videoCategoryId: MUSIC_CATEGORY,
      regionCode: process.env.YOUTUBE_REGION_CODE?.trim() || "IN",
      maxResults: String(Math.min(25, limit * 2)),
      ...(cursor ? { pageToken: cursor } : {}),
    });
    const items = (data.items ?? [])
      .map((v) => normalizeYoutube(v))
      .filter((t): t is Track => t !== null && (t.duration === null || t.duration <= 900))
      .slice(0, limit);
    return { items, nextCursor: data.nextPageToken ?? null };
  },
};
