import { genres, moods } from "@/data/categories";
import type { GenreId, MoodId } from "@/data/music";

export function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* ------------------------------------------------------------------ */
/* Suggestions (genres; songs/artists/albums come from live search)    */
/* ------------------------------------------------------------------ */

export type SuggestionKind = "genre";

export interface Suggestion {
  id: string;
  kind: SuggestionKind;
  label: string;
  hint: string;
  /** Text placed in the search box when picked (ignored for genres). */
  value: string;
  genreId?: GenreId;
}

const pool: Suggestion[] = genres.map((g) => ({
  id: `genre:${g.id}`,
  kind: "genre",
  label: g.name,
  hint: "Genre",
  value: g.name,
  genreId: g.id,
}));

function rank(s: Suggestion, q: string): number | null {
  const label = normalize(s.label);
  const extra = (genres.find((g) => g.id === s.genreId)?.aliases ?? []).map(normalize);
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
  ranked.sort((a, b) => a.r - b.r || a.s.label.localeCompare(b.s.label));
  return ranked.slice(0, limit).map((x) => x.s);
}

/** Shown when the search box is focused but empty. */
export function popularSuggestions(): Suggestion[] {
  return pool.filter((s) => ["genre:lo-fi", "genre:jazz", "genre:bollywood", "genre:indie"].includes(s.id));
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
