import type { GenreId, MoodId } from "@/data/music";

/** Every source Radio-Jockey can discover music from. */
export type ProviderId = "jamendo" | "youtube" | "audius" | "spotify";

export const providerMeta: Record<
  ProviderId,
  { label: string; /** What the listener hears through. */ playbackLabel: string }
> = {
  jamendo: { label: "Jamendo", playbackLabel: "Jamendo stream" },
  audius: { label: "Audius", playbackLabel: "Audius stream" },
  youtube: { label: "YouTube", playbackLabel: "YouTube player" },
  spotify: { label: "Spotify", playbackLabel: "Spotify player" },
};

/**
 * How a track can actually be played.
 * - stream: a direct audio URL we may play in our own radio player.
 * - embed: the provider's official embedded player (we never touch the audio).
 * - unavailable: discoverable but not playable here; `reason` explains why.
 */
export type Playback =
  | { kind: "stream"; url: string }
  | { kind: "embed"; embedUrl: string }
  | { kind: "unavailable"; reason: string };

export interface TrackLicense {
  name: string;
  url: string | null;
}

/** The one track shape every provider is normalised into. */
export interface Track {
  /** Globally unique: `${provider}:${providerId}`. */
  id: string;
  provider: ProviderId;
  providerId: string;
  title: string;
  artist: string;
  album: string | null;
  artwork: string | null;
  /** Seconds, when the provider reports it. */
  duration: number | null;
  genres: string[];
  playback: Playback;
  /** Canonical page for this track on the provider (required for attribution). */
  sourceUrl: string | null;
  license: TrackLicense | null;
  /** True only when the provider says authorised lyrics can be fetched. */
  hasLyrics: boolean;
}

export type ProviderStatus =
  | { id: ProviderId; state: "ok"; count: number }
  | { id: ProviderId; state: "disabled"; message: string }
  | { id: ProviderId; state: "error"; message: string; retryAfter?: number };

/** Opaque per-provider paging position (an offset or a page token). */
export type Cursors = Partial<Record<ProviderId, string>>;

export interface SearchParams {
  query: string;
  genre: GenreId | null;
  mood: MoodId | null;
  /** Where each provider should continue from; absent means the first page. */
  cursors: Cursors;
  /** Per-provider page size. */
  limit: number;
}

export interface SearchResponse {
  items: Track[];
  /** Pass back as `cursors` to fetch the next page. Providers that are exhausted are omitted. */
  nextCursors: Cursors;
  hasMore: boolean;
  providers: ProviderStatus[];
}

export interface LyricLine {
  /** Seconds from the start, only present for synced lyrics. */
  time: number | null;
  text: string;
}

export type LyricsResponse =
  | { available: true; synced: boolean; lines: LyricLine[]; source: string }
  | { available: false };

/** A provider returns tracks for one page, or throws ProviderError. */
export interface ProviderPage {
  items: Track[];
  /** Null when there is nothing further to load. */
  nextCursor: string | null;
}

export interface MusicProvider {
  id: ProviderId;
  /** False when required credentials are missing. */
  isEnabled(): boolean;
  disabledReason(): string;
  search(params: Omit<SearchParams, "cursors"> & { cursor?: string }): Promise<ProviderPage>;
  trending(params: { cursor?: string; limit: number }): Promise<ProviderPage>;
}

export class ProviderError extends Error {
  constructor(
    message: string,
    /** Seconds to wait before trying again, when the provider said so. */
    readonly retryAfter?: number,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}
