import "server-only";

import { audius } from "./providers/audius";
import { jamendo } from "./providers/jamendo";
import { spotify } from "./providers/spotify";
import { youtube } from "./providers/youtube";
import { dedupeTracks } from "./dedupe";
import { cooldownRemaining, startCooldown, ttlCache } from "./infra";
import {
  ProviderError,
  type Cursors,
  type MusicProvider,
  type ProviderId,
  type ProviderPage,
  type ProviderStatus,
  type SearchParams,
  type SearchResponse,
  type Track,
} from "./types";

/** Order matters: it is also the interleave order of merged results. */
const PROVIDERS: MusicProvider[] = [jamendo, audius, youtube, spotify];

/** Seconds a result page is cached. YouTube is pricier (100 quota units/search). */
const TTL: Record<ProviderId, number> = { jamendo: 300, audius: 300, youtube: 1800, spotify: 300 };

function interleave(lists: Track[][]): Track[] {
  const out: Track[] = [];
  const longest = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < longest; i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

async function runProvider(
  p: MusicProvider,
  key: string,
  load: () => Promise<ProviderPage>,
): Promise<{ status: ProviderStatus; page: ProviderPage | null }> {
  if (!p.isEnabled()) {
    return { status: { id: p.id, state: "disabled", message: p.disabledReason() }, page: null };
  }
  const left = cooldownRemaining(p.id);
  if (left > 0) {
    return {
      status: {
        id: p.id,
        state: "error",
        message: `${p.id} is paused after hitting a limit`,
        retryAfter: left,
      },
      page: null,
    };
  }
  try {
    const page = await ttlCache(`${p.id}:${key}`, TTL[p.id], load);
    return { status: { id: p.id, state: "ok", count: page.items.length }, page };
  } catch (err) {
    const e = err instanceof ProviderError ? err : new ProviderError("Unexpected provider failure");
    if (e.retryAfter) startCooldown(p.id, e.retryAfter);
    if (!(err instanceof ProviderError)) console.error(`[music:${p.id}]`, err);
    return {
      status: { id: p.id, state: "error", message: e.message, retryAfter: e.retryAfter },
      page: null,
    };
  }
}

async function gather(
  keyBase: string,
  cursors: Cursors,
  call: (p: MusicProvider, cursor: string | undefined) => Promise<ProviderPage>,
): Promise<SearchResponse> {
  // A provider with no cursor on a later page is exhausted: skip it. The first
  // page is the only time every provider is asked with an empty cursor.
  const isFirstPage = Object.keys(cursors).length === 0;
  const active = PROVIDERS.filter((p) => isFirstPage || cursors[p.id] !== undefined);

  const results = await Promise.all(
    active.map((p) =>
      runProvider(p, `${keyBase}:${cursors[p.id] ?? ""}`, () => call(p, cursors[p.id])),
    ),
  );

  const nextCursors: Cursors = {};
  results.forEach((r, i) => {
    const next = r.page?.nextCursor;
    if (next) nextCursors[active[i].id] = next;
  });

  const items = dedupeTracks(interleave(results.map((r) => r.page?.items ?? [])));
  // Disabled providers are reported only when nothing else answered, to keep the UI quiet.
  return {
    items,
    nextCursors,
    hasMore: Object.keys(nextCursors).length > 0,
    providers: results.map((r) => r.status),
  };
}

export function searchAll(params: SearchParams): Promise<SearchResponse> {
  const { query, genre, mood, cursors, limit } = params;
  const keyBase = JSON.stringify([query.trim().toLowerCase(), genre, mood, limit]);
  return gather(`s:${keyBase}`, cursors, (p, cursor) =>
    p.search({ query, genre, mood, limit, cursor }),
  );
}

export function trendingAll(cursors: Cursors, limit: number): Promise<SearchResponse> {
  return gather(`t:${limit}`, cursors, (p, cursor) => p.trending({ limit, cursor }));
}
