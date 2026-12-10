import type { NextRequest } from "next/server";

import { searchAll } from "@/lib/music/search";
import { PAGE_SIZE, asGenre, asMood, json, limited, parseCursors } from "@/lib/music/request";

export async function GET(req: NextRequest) {
  const blocked = limited(req, 40, 60);
  if (blocked) return blocked;

  const sp = req.nextUrl.searchParams;
  const query = (sp.get("q") ?? "").trim().slice(0, 100);
  const genre = asGenre(sp.get("genre"));
  const mood = asMood(sp.get("mood"));
  const cursors = parseCursors(sp.get("cursors"));
  if (!cursors) return json({ error: "Invalid cursors" }, 400);
  if (!query && !genre && !mood) return json({ error: "Provide q, genre or mood" }, 400);

  const result = await searchAll({ query, genre, mood, cursors, limit: PAGE_SIZE });
  return json(result, 200, { "Cache-Control": "private, max-age=60" });
}
