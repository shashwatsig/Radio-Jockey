import { genres, moods } from "@/data/categories";
import {
  getTrackById,
  tracks,
  type GenreId,
  type MoodId,
  type Track,
} from "@/data/music";

export function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* ------------------------------------------------------------------ */
/* Searching                                                           */
/* ------------------------------------------------------------------ */

function fieldsFor(track: Track) {
  const genre = genres.find((g) => g.id === track.genre);
  const moodNames = track.mood.map((m) => moods.find((x) => x.id === m)?.name ?? m);
  return {
    title: normalize(track.title),
    artist: normalize(track.artist),
    album: normalize(track.album),
    genre: normalize([genre?.name, ...(genre?.aliases ?? [])].join(" ")),
    mood: normalize(moodNames.join(" ")),
  };
}

/**
 * Matches every word of the query against title, artist, album, genre and
 * mood. Results are ranked: title > artist/album > genre/mood.
 */
export function searchTracks(list: Track[], query: string): Track[] {
  const tokens = normalize(query).split(" ").filter(Boolean);
  if (tokens.length === 0) return list;

  const scored: { track: Track; score: number }[] = [];
  for (const track of list) {
    const f = fieldsFor(track);
    let total = 0;
    let matchedAll = true;
    for (const token of tokens) {
      let best = 0;
      if (f.title.includes(token)) best = Math.max(best, f.title.startsWith(token) ? 5 : 4);
      if (f.artist.includes(token)) best = Math.max(best, 3);
      if (f.album.includes(token)) best = Math.max(best, 3);
      if (f.genre.includes(token)) best = Math.max(best, 2);
      if (f.mood.includes(token)) best = Math.max(best, 1);
      if (best === 0) {
        matchedAll = false;
        break;
      }
      total += best;
    }
    if (matchedAll) scored.push({ track, score: total });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.track);
}

/* ------------------------------------------------------------------ */
/* Suggestions                                                         */
/* ------------------------------------------------------------------ */

export type SuggestionKind = "track" | "artist" | "album" | "genre";

export interface Suggestion {
  id: string;
  kind: SuggestionKind;
  label: string;
  hint: string;
  /** Text placed in the search box when picked (ignored for genres). */
  value: string;
  genreId?: GenreId;
}

const kindOrder: Record<SuggestionKind, number> = {
  genre: 0,
  artist: 1,
  track: 2,
  album: 3,
};

function buildPool(): Suggestion[] {
  const pool: Suggestion[] = [];
  for (const g of genres) {
    pool.push({
      id: `genre:${g.id}`,
      kind: "genre",
      label: g.name,
      hint: "Genre",
      value: g.name,
      genreId: g.id,
    });
  }
  const artists = new Set<string>();
  const albums = new Map<string, string>();
  for (const t of tracks) {
    artists.add(t.artist);
    albums.set(t.album, t.artist);
    pool.push({
      id: `track:${t.id}`,
      kind: "track",
      label: t.title,
      hint: `Song · ${t.artist}`,
      value: t.title,
    });
  }
  for (const a of artists) {
    pool.push({ id: `artist:${a}`, kind: "artist", label: a, hint: "Artist", value: a });
  }
  for (const [album, artist] of albums) {
    pool.push({
      id: `album:${album}`,
      kind: "album",
      label: album,
      hint: `Album · ${artist}`,
      value: album,
    });
  }
  return pool;
}

const pool = buildPool();

function rank(s: Suggestion, q: string): number | null {
  const label = normalize(s.label);
  const extra =
    s.kind === "genre"
      ? (genres.find((g) => g.id === s.genreId)?.aliases ?? []).map(normalize)
      : [];
  if (label.startsWith(q)) return 0;
  if (label.split(" ").some((w) => w.startsWith(q))) return 1;
  if (extra.some((a) => a.startsWith(q))) return 1;
  if (label.includes(q)) return 2;
  return null;
}

export function getSuggestions(query: string, limit = 7): Suggestion[] {
  const q = normalize(query);
  if (!q) return [];
  const ranked: { s: Suggestion; r: number }[] = [];
  for (const s of pool) {
    const r = rank(s, q);
    if (r !== null) ranked.push({ s, r });
  }
  ranked.sort(
    (a, b) =>
      a.r - b.r ||
      kindOrder[a.s.kind] - kindOrder[b.s.kind] ||
      a.s.label.localeCompare(b.s.label),
  );
  return ranked.slice(0, limit).map((x) => x.s);
}

/** Shown when the search box is focused but empty. */
export function popularSuggestions(): Suggestion[] {
  const pick = (id: string) => pool.find((s) => s.id === id);
  const track = (id: string) => {
    const t = getTrackById(id);
    return t ? pick(`track:${t.id}`) : undefined;
  };
  const artist = (id: string) => {
    const t = getTrackById(id);
    return t ? pick(`artist:${t.artist}`) : undefined;
  };
  return [
    pick("genre:lo-fi"),
    pick("genre:jazz"),
    pick("genre:bollywood"),
    artist("pop-01"),
    track("bw-02"),
    track("lofi-01"),
  ].filter((s): s is Suggestion => s !== undefined);
}

/* ------------------------------------------------------------------ */
/* URL params (e.g. links from the landing page)                       */
/* ------------------------------------------------------------------ */

export interface Filters {
  query: string;
  genre: GenreId | null;
  mood: MoodId | null;
}

export function resolveGenre(raw: string | null): GenreId | null {
  if (!raw) return null;
  const n = normalize(raw);
  const match = genres.find(
    (g) =>
      g.id === n ||
      normalize(g.name) === n ||
      g.aliases.some((a) => normalize(a) === n),
  );
  return match?.id ?? null;
}

export function resolveMood(raw: string | null): MoodId | null {
  if (!raw) return null;
  const n = normalize(raw);
  const match = moods.find(
    (m) =>
      m.id === n ||
      normalize(m.name) === n ||
      m.aliases.some((a) => normalize(a) === n),
  );
  return match?.id ?? null;
}

export function filtersFromParams(params: {
  get(name: string): string | null;
}): Filters {
  const genreRaw = params.get("genre");
  const moodRaw = params.get("mood");
  let query = params.get("q") ?? "";
  const genre = resolveGenre(genreRaw);
  const mood = resolveMood(moodRaw);
  // Unknown values fall back to a plain text search so links never dead-end.
  if (!query && genreRaw && !genre) query = genreRaw;
  if (!query && moodRaw && !mood) query = moodRaw;
  return { query, genre, mood };
}

export function applyFilters(filters: Filters): Track[] {
  let list = tracks;
  if (filters.genre) list = list.filter((t) => t.genre === filters.genre);
  if (filters.mood) {
    const mood = filters.mood;
    list = list.filter((t) => t.mood.includes(mood));
  }
  return searchTracks(list, filters.query);
}
