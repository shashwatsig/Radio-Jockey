import { genres, getGenre } from "@/data/categories";
import type { GenreId } from "@/data/music";
import type { Track } from "./types";

export interface TrackGenre {
  /** Normalized comparison key (canonical GenreId or normalized genre group). */
  key: string;
  /** Human-readable genre label. */
  label: string;
  /** Canonical app GenreId when this track maps to one of the 8 app genres. */
  genreId: GenreId | null;
  /** Free-text search query when `genreId` is null (e.g. "electronic"). */
  query: string;
}

const CANONICAL_KEYWORDS: Record<GenreId, string[]> = {
  bollywood: ["bollywood", "hindi", "filmi", "indian", "punjabi", "desi", "bhangra", "sufi"],
  "english-pop": ["english-pop", "english pop", "pop", "synthpop", "electropop", "dance pop", "teen pop", "pop music"],
  indie: ["indie", "folk", "alternative", "indie rock", "indie pop", "singer-songwriter", "bedroom pop", "acoustic"],
  "lo-fi": ["lo-fi", "lofi", "lo fi", "chillhop", "ambient", "chillout", "chill beats", "study beats", "downtempo"],
  classical: ["classical", "orchestral", "symphony", "baroque", "opera", "chamber", "philharmonic"],
  rock: ["rock", "classic rock", "hard rock", "alt-rock", "alt rock", "post-rock", "punk", "metal", "grunge"],
  jazz: ["jazz", "blues", "swing", "bebop", "bossa nova", "smooth jazz"],
  retro: ["retro", "retro hits", "soul", "funk", "oldies", "disco", "motown", "70s", "80s", "90s"],
};

const EXTRA_GROUPS: { key: string; label: string; keywords: string[] }[] = [
  {
    key: "electronic",
    label: "Electronic",
    keywords: ["electronic", "edm", "house", "techno", "trance", "dubstep", "electro", "synthwave", "drum and bass", "dnb", "dance"],
  },
  {
    key: "hip-hop",
    label: "Hip-Hop / Rap",
    keywords: ["hip-hop", "hip hop", "hiphop", "rap", "trap", "drill"],
  },
  {
    key: "r&b",
    label: "R&B",
    keywords: ["r&b", "rnb", "contemporary r&b"],
  },
  {
    key: "latin",
    label: "Latin",
    keywords: ["latin", "reggaeton", "salsa", "bachata", "latin pop", "urbano"],
  },
  {
    key: "country",
    label: "Country",
    keywords: ["country", "americana", "bluegrass"],
  },
  {
    key: "reggae",
    label: "Reggae",
    keywords: ["reggae", "dancehall", "afrobeats", "afrobeat"],
  },
  {
    key: "k-pop",
    label: "K-Pop",
    keywords: ["k-pop", "kpop"],
  },
  {
    key: "soundtrack",
    label: "Soundtrack",
    keywords: ["soundtrack", "cinematic", "film score"],
  },
];

function norm(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsKeyword(text: string, keyword: string): boolean {
  const escaped = escapeRegex(keyword);
  const re = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i");
  return re.test(text);
}

/** Maps a single raw genre tag to a canonical app GenreId if it matches one. */
export function toCanonicalGenre(raw: string): GenreId | null {
  const n = norm(raw);
  if (!n) return null;
  for (const g of genres) {
    if (g.id === n || norm(g.name) === n || g.aliases.some((a) => norm(a) === n)) {
      return g.id;
    }
  }
  for (const [id, keywords] of Object.entries(CANONICAL_KEYWORDS) as [GenreId, string[]][]) {
    if (keywords.some((kw) => n === kw || containsKeyword(n, kw))) {
      return id;
    }
  }
  return null;
}

function toExtraGroup(raw: string): { key: string; label: string } | null {
  const n = norm(raw);
  if (!n) return null;
  for (const group of EXTRA_GROUPS) {
    if (group.keywords.some((kw) => n === kw || containsKeyword(n, kw))) {
      return { key: group.key, label: group.label };
    }
  }
  return null;
}

/**
 * Extracts normalized genre tags from metadata strings (e.g. YouTube video tags
 * and title) using word-boundary matching to avoid false positives.
 */
export function inferGenresFromMetadata(parts: (string | undefined | null)[]): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  const add = (g: string) => {
    if (!seen.has(g)) {
      seen.add(g);
      found.push(g);
    }
  };

  for (const rawPart of parts) {
    if (!rawPart) continue;
    const text = norm(rawPart);
    if (!text) continue;

    for (const [id, keywords] of Object.entries(CANONICAL_KEYWORDS) as [GenreId, string[]][]) {
      if (keywords.some((kw) => containsKeyword(text, kw))) {
        add(id);
      }
    }
    for (const group of EXTRA_GROUPS) {
      if (group.keywords.some((kw) => containsKeyword(text, kw))) {
        add(group.key);
      }
    }
  }

  return found;
}

function genreFromTag(raw: string): TrackGenre | null {
  const canonical = toCanonicalGenre(raw);
  if (canonical) {
    return {
      key: canonical,
      label: getGenre(canonical).name,
      genreId: canonical,
      query: "",
    };
  }
  const extra = toExtraGroup(raw);
  if (extra) {
    return {
      key: extra.key,
      label: extra.label,
      genreId: null,
      query: `${extra.key} music`,
    };
  }
  const cleaned = norm(raw);
  if (!cleaned || cleaned === "music" || cleaned === "all" || cleaned === "other") return null;
  return {
    key: cleaned,
    label: raw.trim(),
    genreId: null,
    query: `${cleaned} music`,
  };
}

/**
 * Determines the primary genre of a track. If the listener picked a genre
 * filter (e.g. on Explore), that explicit genre takes priority.
 */
export function resolveTrackGenre(
  track: Pick<Track, "genres" | "title" | "album" | "artist">,
  explicitGenre?: GenreId | null,
): TrackGenre | null {
  if (explicitGenre) {
    return {
      key: explicitGenre,
      label: getGenre(explicitGenre).name,
      genreId: explicitGenre,
      query: "",
    };
  }

  // Prefer canonical app genres over extra/free-text tags when a track carries multiple.
  for (const raw of track.genres) {
    const canonical = toCanonicalGenre(raw);
    if (canonical) {
      return {
        key: canonical,
        label: getGenre(canonical).name,
        genreId: canonical,
        query: "",
      };
    }
  }

  for (const raw of track.genres) {
    const resolved = genreFromTag(raw);
    if (resolved) return resolved;
  }

  const inferred = inferGenresFromMetadata([track.title, track.album]);
  for (const tag of inferred) {
    const resolved = genreFromTag(tag);
    if (resolved) return resolved;
  }

  return null;
}

/** Returns true if `track` belongs to `target` genre. */
export function tracksMatchGenre(
  track: Pick<Track, "genres" | "title" | "album" | "artist">,
  target: TrackGenre,
): boolean {
  const tags = track.genres.length > 0
    ? track.genres
    : inferGenresFromMetadata([track.title, track.album]);

  if (tags.length === 0) return false;

  if (target.genreId) {
    return tags.some((raw) => toCanonicalGenre(raw) === target.genreId);
  }

  return tags.some((raw) => {
    const g = genreFromTag(raw);
    return g !== null && g.key === target.key;
  });
}
