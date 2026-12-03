/**
 * Radio-Jockey music catalogue.
 *
 * Pure data + types. No React, no UI imports, so it can be swapped for an
 * API later without touching any component.
 *
 * NOTE: every artist, album and song below is fictional sample metadata.
 * Artwork is original generated SVG (see scripts/generate-artwork.mjs).
 * Audio points at SoundHelix's free-to-use example tracks, so several
 * catalogue entries share a sample file until real licensed audio is added.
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

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  /** Path or URL of the cover image. */
  artwork: string;
  /** Playable audio source (used from Phase 3). */
  audioUrl: string;
  /** Length in seconds, when known. Otherwise read from audio metadata. */
  duration?: number;
  genre: GenreId;
  mood: MoodId[];
  stationId: string;
}

const audio = (n: number) =>
  `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${n}.mp3`;

export const tracks: Track[] = [
  // Bollywood
  {
    id: "bw-01",
    title: "Chandni Chowk Serenade",
    artist: "Meera Kashyap",
    album: "Rangrez Nights",
    artwork: "/artwork/bw-01.svg",
    audioUrl: audio(1),
    genre: "bollywood",
    mood: ["romantic", "nostalgic"],
    stationId: "station-bollywood",
  },
  {
    id: "bw-02",
    title: "Monsoon Mehfil",
    artist: "Anaya Desai",
    album: "Barkha",
    artwork: "/artwork/bw-02.svg",
    audioUrl: audio(2),
    genre: "bollywood",
    mood: ["romantic", "chill"],
    stationId: "station-bollywood",
  },
  {
    id: "bw-03",
    title: "Dhol Pe Naach",
    artist: "Rohan Verma Collective",
    album: "Shaadi Season",
    artwork: "/artwork/bw-03.svg",
    audioUrl: audio(3),
    genre: "bollywood",
    mood: ["energetic"],
    stationId: "station-bollywood",
  },
  // English Pop
  {
    id: "pop-01",
    title: "Neon Afternoon",
    artist: "Juno Hart",
    album: "Golden Hour Static",
    artwork: "/artwork/pop-01.svg",
    audioUrl: audio(4),
    genre: "english-pop",
    mood: ["energetic"],
    stationId: "station-english-pop",
  },
  {
    id: "pop-02",
    title: "Postcards From Tomorrow",
    artist: "Tessa Quill",
    album: "Letters Never Sent",
    artwork: "/artwork/pop-02.svg",
    audioUrl: audio(5),
    genre: "english-pop",
    mood: ["romantic"],
    stationId: "station-english-pop",
  },
  {
    id: "pop-03",
    title: "Slow Motion Summer",
    artist: "The Marigolds",
    album: "Sunburnt Radio",
    artwork: "/artwork/pop-03.svg",
    audioUrl: audio(6),
    genre: "english-pop",
    mood: ["chill", "nostalgic"],
    stationId: "station-english-pop",
  },
  // Indie
  {
    id: "ind-01",
    title: "Porch Light Sessions",
    artist: "Elm & Ember",
    album: "Small Town Weather",
    artwork: "/artwork/ind-01.svg",
    audioUrl: audio(7),
    genre: "indie",
    mood: ["chill", "nostalgic"],
    stationId: "station-indie",
  },
  {
    id: "ind-02",
    title: "Cartography of You",
    artist: "Wren Alder",
    album: "Fieldnotes",
    artwork: "/artwork/ind-02.svg",
    audioUrl: audio(8),
    genre: "indie",
    mood: ["romantic", "focus"],
    stationId: "station-indie",
  },
  {
    id: "ind-03",
    title: "Bicycle Bells",
    artist: "The Quiet Orchard",
    album: "Orchard Tapes",
    artwork: "/artwork/ind-03.svg",
    audioUrl: audio(9),
    genre: "indie",
    mood: ["energetic", "nostalgic"],
    stationId: "station-indie",
  },
  // Lo-Fi
  {
    id: "lofi-01",
    title: "Rainy Window Study",
    artist: "Mochi Beats",
    album: "Tabletop Dreams",
    artwork: "/artwork/lofi-01.svg",
    audioUrl: audio(10),
    genre: "lo-fi",
    mood: ["focus", "chill"],
    stationId: "station-lo-fi",
  },
  {
    id: "lofi-02",
    title: "3AM Vending Machine",
    artist: "Static Kitten",
    album: "Night Bus Notes",
    artwork: "/artwork/lofi-02.svg",
    audioUrl: audio(11),
    genre: "lo-fi",
    mood: ["late-night", "chill"],
    stationId: "station-lo-fi",
  },
  {
    id: "lofi-03",
    title: "Cassette Sunrise",
    artist: "Pebble & Pine",
    album: "Slow Mornings",
    artwork: "/artwork/lofi-03.svg",
    audioUrl: audio(12),
    genre: "lo-fi",
    mood: ["chill", "focus"],
    stationId: "station-lo-fi",
  },
  // Classical
  {
    id: "cls-01",
    title: "Nocturne in Amber",
    artist: "Elena Marchetti",
    album: "Candlelit Preludes",
    artwork: "/artwork/cls-01.svg",
    audioUrl: audio(13),
    genre: "classical",
    mood: ["romantic", "late-night"],
    stationId: "station-classical",
  },
  {
    id: "cls-02",
    title: "Sonata for a Quiet Library",
    artist: "Anton Reiss Quartet",
    album: "Chamber Hours",
    artwork: "/artwork/cls-02.svg",
    audioUrl: audio(14),
    genre: "classical",
    mood: ["focus"],
    stationId: "station-classical",
  },
  {
    id: "cls-03",
    title: "Winter Allegro",
    artist: "Lucia Ferraro",
    album: "Four Rooms",
    artwork: "/artwork/cls-03.svg",
    audioUrl: audio(15),
    genre: "classical",
    mood: ["energetic", "focus"],
    stationId: "station-classical",
  },
  // Rock
  {
    id: "rck-01",
    title: "Highway Thunder",
    artist: "The Rusty Anchors",
    album: "Asphalt Gospel",
    artwork: "/artwork/rck-01.svg",
    audioUrl: audio(16),
    genre: "rock",
    mood: ["energetic"],
    stationId: "station-rock",
  },
  {
    id: "rck-02",
    title: "Burn the Tape",
    artist: "Cinder Road",
    album: "Static & Smoke",
    artwork: "/artwork/rck-02.svg",
    audioUrl: audio(17),
    genre: "rock",
    mood: ["energetic", "nostalgic"],
    stationId: "station-rock",
  },
  {
    id: "rck-03",
    title: "Midnight Amplifier",
    artist: "Dust & Diesel",
    album: "Loud Lanterns",
    artwork: "/artwork/rck-03.svg",
    audioUrl: audio(1),
    genre: "rock",
    mood: ["late-night", "energetic"],
    stationId: "station-rock",
  },
  // Jazz
  {
    id: "jzz-01",
    title: "Smoke Rings at Midnight",
    artist: "Sylvie Dubois Trio",
    album: "After Hours",
    artwork: "/artwork/jzz-01.svg",
    audioUrl: audio(2),
    genre: "jazz",
    mood: ["late-night", "romantic"],
    stationId: "station-jazz",
  },
  {
    id: "jzz-02",
    title: "Brushed Snare Lullaby",
    artist: "Marcus Ellery Quintet",
    album: "Corner Table",
    artwork: "/artwork/jzz-02.svg",
    audioUrl: audio(3),
    genre: "jazz",
    mood: ["chill", "focus"],
    stationId: "station-jazz",
  },
  {
    id: "jzz-03",
    title: "Uptown Shuffle",
    artist: "The Copper Keys",
    album: "Brass & Velvet",
    artwork: "/artwork/jzz-03.svg",
    audioUrl: audio(4),
    genre: "jazz",
    mood: ["energetic", "nostalgic"],
    stationId: "station-jazz",
  },
  // Retro Hits
  {
    id: "rtr-01",
    title: "Jukebox Valentine",
    artist: "Dolly Ray & The Starlighters",
    album: "Saturday at the Soda Shop",
    artwork: "/artwork/rtr-01.svg",
    audioUrl: audio(5),
    genre: "retro",
    mood: ["nostalgic", "romantic"],
    stationId: "station-retro",
  },
  {
    id: "rtr-02",
    title: "Radio Days",
    artist: "Billy Hollis Orchestra",
    album: "Wireless Nights",
    artwork: "/artwork/rtr-02.svg",
    audioUrl: audio(6),
    genre: "retro",
    mood: ["nostalgic", "chill"],
    stationId: "station-retro",
  },
  {
    id: "rtr-03",
    title: "Twist at Twilight",
    artist: "The Velvet Cadillacs",
    album: "Drive-In Hits",
    artwork: "/artwork/rtr-03.svg",
    audioUrl: audio(7),
    genre: "retro",
    mood: ["energetic", "nostalgic"],
    stationId: "station-retro",
  },
];

export const featuredTrackIds = ["bw-01", "jzz-01", "pop-02", "cls-01"];

export const trendingTrackIds = [
  "pop-01",
  "bw-03",
  "lofi-01",
  "rck-01",
  "ind-01",
  "rtr-03",
  "bw-02",
  "jzz-03",
];

export function getTrackById(id: string | null | undefined): Track | undefined {
  if (!id) return undefined;
  return tracks.find((t) => t.id === id);
}

export function getTracksByIds(ids: string[]): Track[] {
  return ids
    .map((id) => getTrackById(id))
    .filter((t): t is Track => t !== undefined);
}
