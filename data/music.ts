/**
 * Radio-Jockey taxonomy.
 *
 * Genres and moods are the app's own browsing vocabulary. Actual tracks are
 * never hardcoded: they come from YouTube Data API v3 in lib/music and share
 * the `Track` type from lib/music/types.
 */

export type GenreId =
  | "bollywood"
  | "english-pop"
  | "indie"
  | "lo-fi"
  | "classical"
  | "rock"
  | "jazz"
  | "retro";

export type MoodId =
  | "chill"
  | "focus"
  | "romantic"
  | "energetic"
  | "nostalgic"
  | "late-night";
