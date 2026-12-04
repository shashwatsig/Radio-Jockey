import type { GenreId, MoodId } from "@/data/music";

/**
 * How Radio-Jockey's genres and moods translate into each provider's own
 * vocabulary. Jamendo/Audius use tags and genre names; YouTube/Spotify only
 * understand free text.
 */
export const genreTaxonomy: Record<
  GenreId,
  { jamendoTags: string[]; audiusGenre: string | null; text: string }
> = {
  bollywood: { jamendoTags: ["bollywood", "indian", "world"], audiusGenre: null, text: "bollywood" },
  "english-pop": { jamendoTags: ["pop"], audiusGenre: "Pop", text: "pop" },
  indie: { jamendoTags: ["indie", "folk", "alternative"], audiusGenre: "Alternative", text: "indie" },
  "lo-fi": { jamendoTags: ["lofi", "chillhop", "ambient"], audiusGenre: "Lo-Fi", text: "lofi" },
  classical: { jamendoTags: ["classical", "orchestral"], audiusGenre: "Classical", text: "classical" },
  rock: { jamendoTags: ["rock"], audiusGenre: "Rock", text: "rock" },
  jazz: { jamendoTags: ["jazz", "blues"], audiusGenre: "Jazz", text: "jazz" },
  retro: { jamendoTags: ["retro", "soul", "funk"], audiusGenre: null, text: "retro classic" },
};

export const moodTaxonomy: Record<MoodId, { jamendoTags: string[]; text: string }> = {
  chill: { jamendoTags: ["chill", "relaxing"], text: "chill" },
  focus: { jamendoTags: ["focus", "ambient"], text: "focus study" },
  romantic: { jamendoTags: ["romantic", "love"], text: "romantic" },
  energetic: { jamendoTags: ["energetic", "upbeat"], text: "energetic" },
  nostalgic: { jamendoTags: ["nostalgic", "retro"], text: "nostalgic" },
  "late-night": { jamendoTags: ["night", "dark"], text: "late night" },
};

export function jamendoTagsFor(genre: GenreId | null, mood: MoodId | null): string[] {
  return [
    ...(genre ? genreTaxonomy[genre].jamendoTags : []),
    ...(mood ? moodTaxonomy[mood].jamendoTags : []),
  ];
}

/** Free-text query for providers without tags (YouTube, Spotify). */
export function textQueryFor(query: string, genre: GenreId | null, mood: MoodId | null): string {
  const parts = [query.trim()];
  if (genre) parts.push(genreTaxonomy[genre].text);
  if (mood) parts.push(moodTaxonomy[mood].text);
  const text = parts.filter(Boolean).join(" ");
  // A bare genre/mood has no "song" in it; nudge towards music.
  return !query.trim() && text ? `${text} music` : text;
}
