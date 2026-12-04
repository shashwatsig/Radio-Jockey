import type { Cursors, LyricsResponse, SearchResponse } from "./types";
import type { GenreId, MoodId } from "@/data/music";

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly retryAfter?: number) {
    super(message);
  }
}

async function get<T>(url: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError("You appear to be offline. Check your connection and try again.", 0);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    const retry = Number(res.headers.get("retry-after")) || undefined;
    throw new ApiError(body?.error ?? `Request failed (${res.status})`, res.status, retry);
  }
  return (await res.json()) as T;
}

export interface SearchQuery {
  query: string;
  genre: GenreId | null;
  mood: MoodId | null;
}

export function fetchSearch(q: SearchQuery, cursors: Cursors, signal?: AbortSignal) {
  const sp = new URLSearchParams();
  if (q.query.trim()) sp.set("q", q.query.trim());
  if (q.genre) sp.set("genre", q.genre);
  if (q.mood) sp.set("mood", q.mood);
  if (Object.keys(cursors).length) sp.set("cursors", JSON.stringify(cursors));
  return get<SearchResponse>(`/api/music/search?${sp}`, signal);
}

export function fetchTrending(cursors: Cursors, signal?: AbortSignal) {
  const sp = new URLSearchParams();
  if (Object.keys(cursors).length) sp.set("cursors", JSON.stringify(cursors));
  return get<SearchResponse>(`/api/music/trending?${sp}`, signal);
}

export function fetchLyrics(provider: string, id: string, signal?: AbortSignal) {
  return get<LyricsResponse>(
    `/api/music/lyrics?provider=${encodeURIComponent(provider)}&id=${encodeURIComponent(id)}`,
    signal,
  );
}
