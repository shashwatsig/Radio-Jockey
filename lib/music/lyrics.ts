import type { LyricLine } from "./types";

const LRC_LINE = /^\s*((?:\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\])+)\s*(.*)$/;
const STAMP = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

/** Parses LRC-style timestamped lyrics; falls back to plain lines. */
export function parseLyrics(raw: string): { synced: boolean; lines: LyricLine[] } {
  const rows = raw.replace(/\r\n?/g, "\n").split("\n");
  const synced: LyricLine[] = [];
  for (const row of rows) {
    const m = row.match(LRC_LINE);
    if (!m) continue;
    for (const s of m[1].matchAll(STAMP)) {
      const frac = s[3] ? Number(`0.${s[3]}`) : 0;
      synced.push({ time: Number(s[1]) * 60 + Number(s[2]) + frac, text: m[2].trim() });
    }
  }
  if (synced.length >= 2) {
    return { synced: true, lines: synced.sort((a, b) => a.time! - b.time!) };
  }
  return {
    synced: false,
    lines: rows.map((text) => ({ time: null, text: text.trimEnd() })),
  };
}
