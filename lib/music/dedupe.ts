import type { Track } from "./types";

/** Lower-cases, strips accents, brackets, "feat." tails and punctuation. */
function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[([].*?[)\]]/g, " ")
    .replace(/\b(feat|ft|featuring)\b.*$/, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Same song from different providers shares this key. */
export function trackKey(t: Pick<Track, "title" | "artist">): string {
  return `${norm(t.title)}|${norm(t.artist)}`;
}

const rankOf = (t: Track) => (t.playback.kind === "stream" ? 0 : t.playback.kind === "embed" ? 1 : 2);

/**
 * Removes duplicates by id and by normalised title+artist. When the same song
 * appears twice, the more directly playable copy wins (stream > embed > none)
 * while keeping the first copy's position.
 */
export function dedupeTracks(tracks: Track[], seen: Iterable<Track> = []): Track[] {
  const byKey = new Map<string, Track>();
  const order: string[] = [];
  const ids = new Set<string>();
  for (const t of seen) {
    byKey.set(trackKey(t), t);
    ids.add(t.id);
  }
  const preexisting = new Set(byKey.keys());
  for (const t of tracks) {
    if (ids.has(t.id)) continue;
    const key = trackKey(t);
    if (preexisting.has(key)) continue; // already shown on an earlier page
    const current = byKey.get(key);
    if (!current) {
      byKey.set(key, t);
      order.push(key);
    } else if (rankOf(t) < rankOf(current)) {
      byKey.set(key, t);
    }
    ids.add(t.id);
  }
  return order.map((k) => byKey.get(k)!);
}
