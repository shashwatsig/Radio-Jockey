import "server-only";

import type { NextRequest } from "next/server";

import { genres, moods } from "@/data/categories";
import type { GenreId, MoodId } from "@/data/music";
import { rateLimit } from "./infra";
import type { Cursors, ProviderId } from "./types";

const PROVIDER_IDS: ProviderId[] = ["jamendo", "youtube", "audius", "spotify"];
export const PAGE_SIZE = 12;

export function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers });
}

/** 429 response when this client is calling our API too often. */
export function limited(req: NextRequest, max: number, windowSeconds: number): Response | null {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const r = rateLimit(`${req.nextUrl.pathname}:${ip}`, max, windowSeconds);
  return r.ok
    ? null
    : json({ error: "Too many requests. Please slow down." }, 429, {
        "Retry-After": String(r.retryAfter),
      });
}

export function parseCursors(raw: string | null): Cursors | null {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
    const out: Cursors = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (!PROVIDER_IDS.includes(k as ProviderId)) return null;
      if (typeof v !== "string" || v.length > 300) return null;
      out[k as ProviderId] = v;
    }
    return out;
  } catch {
    return null;
  }
}

export const asGenre = (v: string | null): GenreId | null =>
  genres.find((g) => g.id === v)?.id ?? null;
export const asMood = (v: string | null): MoodId | null =>
  moods.find((m) => m.id === v)?.id ?? null;
