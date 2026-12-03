import type { GenreId, MoodId } from "./music";

export interface GenreInfo {
  id: GenreId;
  name: string;
  description: string;
  artwork: string;
  /** Extra words that should resolve to this genre (e.g. from landing links). */
  aliases: string[];
}

export interface MoodInfo {
  id: MoodId;
  name: string;
  description: string;
  aliases: string[];
}

export const genres: GenreInfo[] = [
  {
    id: "bollywood",
    name: "Bollywood",
    description: "Filmi melodies, dholak beats and big-screen romance.",
    artwork: "/artwork/genre-bollywood.svg",
    aliases: ["retro bollywood", "hindi", "filmi"],
  },
  {
    id: "english-pop",
    name: "English Pop",
    description: "Hooks, harmonies and sing-along choruses.",
    artwork: "/artwork/genre-english-pop.svg",
    aliases: ["pop"],
  },
  {
    id: "indie",
    name: "Indie",
    description: "Handmade, heartfelt and a little off the map.",
    artwork: "/artwork/genre-indie.svg",
    aliases: ["folk", "alternative"],
  },
  {
    id: "lo-fi",
    name: "Lo-Fi",
    description: "Dusty beats for rainy desks and late nights.",
    artwork: "/artwork/genre-lo-fi.svg",
    aliases: ["lofi", "ambient", "lo fi"],
  },
  {
    id: "classical",
    name: "Classical",
    description: "Strings, keys and timeless composition.",
    artwork: "/artwork/genre-classical.svg",
    aliases: ["orchestral"],
  },
  {
    id: "rock",
    name: "Rock",
    description: "Loud guitars, bigger choruses, open roads.",
    artwork: "/artwork/genre-rock.svg",
    aliases: ["classic rock"],
  },
  {
    id: "jazz",
    name: "Jazz",
    description: "Smoky rooms, brushed drums and improvisation.",
    artwork: "/artwork/genre-jazz.svg",
    aliases: ["blues", "swing"],
  },
  {
    id: "retro",
    name: "Retro Hits",
    description: "Jukebox favourites from the golden era.",
    artwork: "/artwork/genre-retro.svg",
    aliases: ["retro", "soul", "funk", "oldies"],
  },
];

export const moods: MoodInfo[] = [
  {
    id: "chill",
    name: "Chill",
    description: "Slow, warm and unhurried.",
    aliases: [],
  },
  {
    id: "focus",
    name: "Focus",
    description: "Steady rhythms, zero noise.",
    aliases: ["study", "work"],
  },
  {
    id: "romantic",
    name: "Romantic",
    description: "Candlelight and soft strings.",
    aliases: ["love"],
  },
  {
    id: "energetic",
    name: "Energetic",
    description: "Turn it up and move.",
    aliases: ["energy", "workout", "party"],
  },
  {
    id: "nostalgic",
    name: "Nostalgic",
    description: "Golden-era favourites.",
    aliases: ["nostalgia"],
  },
  {
    id: "late-night",
    name: "Late Night",
    description: "Low lights, after-hours company.",
    aliases: ["night", "late night", "latenight"],
  },
];

export function getGenre(id: GenreId): GenreInfo {
  const genre = genres.find((g) => g.id === id);
  if (!genre) throw new Error(`Unknown genre: ${id}`);
  return genre;
}

export function getMood(id: MoodId): MoodInfo {
  const mood = moods.find((m) => m.id === id);
  if (!mood) throw new Error(`Unknown mood: ${id}`);
  return mood;
}
