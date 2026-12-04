import "server-only";

import { ProviderError, type ProviderId } from "./types";

/* ------------------------------------------------------------------ */
/* HTTP with timeout and rate-limit awareness                          */
/* ------------------------------------------------------------------ */

function parseRetryAfter(header: string | null): number | undefined {
  if (!header) return undefined;
  const secs = Number(header);
  if (Number.isFinite(secs)) return Math.max(1, Math.ceil(secs));
  const date = Date.parse(header);
  return Number.isNaN(date) ? undefined : Math.max(1, Math.ceil((date - Date.now()) / 1000));
}

export async function fetchJson<T>(
  url: string,
  init: RequestInit & { timeoutMs?: number; provider: string },
): Promise<T> {
  const { timeoutMs = 8000, provider, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      // We do our own caching (see ttlCache); never let fetch cache secrets-bearing URLs.
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === "TimeoutError";
    throw new ProviderError(
      timedOut ? `${provider} took too long to respond` : `Could not reach ${provider}`,
    );
  }

  if (res.status === 429) {
    throw new ProviderError(
      `${provider} is rate limiting requests`,
      parseRetryAfter(res.headers.get("retry-after")) ?? 60,
      429,
    );
  }
  if (!res.ok) {
    throw new ProviderError(`${provider} responded with ${res.status}`, undefined, res.status);
  }
  try {
    return (await res.json()) as T;
  } catch {
    throw new ProviderError(`${provider} returned an unreadable response`);
  }
}

/* ------------------------------------------------------------------ */
/* In-memory TTL cache with in-flight de-duplication                   */
/* ------------------------------------------------------------------ */

interface Entry {
  value: unknown;
  expires: number;
}

const store = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();
const MAX_ENTRIES = 500;

/**
 * Caches `load()` for `ttlSeconds`. Concurrent calls for one key share a single
 * request, which protects upstream quotas. Failures are never cached.
 * (Per server instance; on serverless it is best-effort, which is fine.)
 */
export async function ttlCache<T>(
  key: string,
  ttlSeconds: number,
  load: () => Promise<T>,
): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as T;

  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;

  const promise = load()
    .then((value) => {
      if (store.size >= MAX_ENTRIES) {
        // Drop the oldest entry (Map keeps insertion order).
        const oldest = store.keys().next().value;
        if (oldest !== undefined) store.delete(oldest);
      }
      store.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
      return value;
    })
    .finally(() => inflight.delete(key));

  inflight.set(key, promise);
  return promise;
}

/* ------------------------------------------------------------------ */
/* Per-provider cool-down after upstream rate-limit / quota errors     */
/* ------------------------------------------------------------------ */

const cooldowns = new Map<ProviderId, number>();

export function startCooldown(id: ProviderId, seconds: number) {
  cooldowns.set(id, Date.now() + seconds * 1000);
}

/** Seconds left on the cool-down, or 0 when the provider may be called. */
export function cooldownRemaining(id: ProviderId): number {
  const until = cooldowns.get(id) ?? 0;
  const left = Math.ceil((until - Date.now()) / 1000);
  if (left <= 0) {
    cooldowns.delete(id);
    return 0;
  }
  return left;
}

/* ------------------------------------------------------------------ */
/* Per-client rate limit for our own API (sliding window)              */
/* ------------------------------------------------------------------ */

const hits = new Map<string, number[]>();

export function rateLimit(
  clientKey: string,
  max: number,
  windowSeconds: number,
): { ok: true } | { ok: false; retryAfter: number } {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const recent = (hits.get(clientKey) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(clientKey, recent);
    return { ok: false, retryAfter: Math.ceil((recent[0] + windowMs - now) / 1000) };
  }
  recent.push(now);
  hits.set(clientKey, recent);
  // Opportunistic cleanup so the map can't grow forever.
  if (hits.size > 2000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
  }
  return { ok: true };
}
