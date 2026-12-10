import type { NextRequest } from "next/server";

import { trendingAll } from "@/lib/music/search";
import { PAGE_SIZE, json, limited, parseCursors } from "@/lib/music/request";

export async function GET(req: NextRequest) {
  const blocked = limited(req, 30, 60);
  if (blocked) return blocked;

  const cursors = parseCursors(req.nextUrl.searchParams.get("cursors"));
  if (!cursors) return json({ error: "Invalid cursors" }, 400);

  const result = await trendingAll(cursors, PAGE_SIZE);
  return json(result, 200, { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200" });
}
