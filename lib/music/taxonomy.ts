import type { GenreId, MoodId } from "@/data/music";

/**
 * How Radio-Jockey's genres and moods translate into YouTube Music search
 * queries so each genre/mood surfaces official tracks and hits.
 */
export const genreTaxonomy: Record<GenreId, { text: string }> = {
  bollywood: { text: "bollywood hit songs" },
  "english-pop": { text: "english pop hit songs" },
  indie: { text: "indie alternative songs" },
  "lo-fi": { text: "lofi chill beats" },
  classical: { text: "classical instrumental music" },
  rock: { text: "rock hit songs" },
  jazz: { text: "jazz music" },
  retro: { text: "retro classic hit songs" },
};

export const moodTaxonomy: Record<MoodId, { text: string }> = {
  chill: { text: "chill songs" },
  focus: { text: "focus study music" },
  romantic: { text: "romantic love songs" },
  energetic: { text: "energetic upbeat songs" },
  nostalgic: { text: "nostalgic classic songs" },
  "late-night": { text: "late night chill songs" },
};

/** Free-text query for YouTube Data API search. */
export function textQueryFor(query: string, genre: GenreId | null, mood: MoodId | null): string {
  const parts = [query.trim()];
  if (genre) parts.push(genreTaxonomy[genre].text);
  if (mood) parts.push(moodTaxonomy[mood].text);
  return parts.filter(Boolean).join(" ");
}
