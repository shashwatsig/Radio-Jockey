import type { NextRequest } from "next/server";

import { ttlCache } from "@/lib/music/infra";
import { parseLyrics } from "@/lib/music/lyrics";
import { fetchJamendoLyrics } from "@/lib/music/providers/jamendo";
import { json, limited } from "@/lib/music/request";
import { ProviderError, type LyricsResponse } from "@/lib/music/types";

/**
 * Lyrics are served only from providers that publish them with the track.
 * Today that is Jamendo (artist-supplied). Nothing is scraped, and any other
 * provider answers { available: false }.
 */
export async function GET(req: NextRequest) {
  const blocked = limited(req, 30, 60);
  if (blocked) return blocked;

  const provider = req.nextUrl.searchParams.get("provider");
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) return json({ error: "Invalid id" }, 400);

  const none: LyricsResponse = { available: false };
  if (provider !== "jamendo" || !process.env.JAMENDO_CLIENT_ID) return json(none);

  try {
    const body = await ttlCache<LyricsResponse>(`lyrics:jamendo:${id}`, 3600, async () => {
      const raw = await fetchJamendoLyrics(id);
      if (!raw) return none;
      const { synced, lines } = parseLyrics(raw);
      return { available: true, synced, lines, source: "Jamendo" };
    });
    return json(body, 200, { "Cache-Control": "public, s-maxage=3600" });
  } catch (err) {
    const status = err instanceof ProviderError && err.status === 429 ? 429 : 502;
    return json({ error: "Lyrics are temporarily unavailable" }, status);
  }
}
