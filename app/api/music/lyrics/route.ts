import type { NextRequest } from "next/server";

import { json, limited } from "@/lib/music/request";
import type { LyricsResponse } from "@/lib/music/types";

/**
 * YouTube tracks do not supply authorised lyrics via Data API v3, so this
 * endpoint cleanly reports { available: false }.
 */
export async function GET(req: NextRequest) {
  const blocked = limited(req, 30, 60);
  if (blocked) return blocked;

  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) return json({ error: "Invalid id" }, 400);

  const none: LyricsResponse = { available: false };
  return json(none);
}
