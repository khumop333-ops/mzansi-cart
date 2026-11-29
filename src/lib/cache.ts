import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

// ---------------------------------------------------------------------------
// Local In-Memory LRU Cache + Sliding Window Rate Limiter Fallback
// ---------------------------------------------------------------------------

interface LruEntry<T> {
  value: T;
  expiresAt: number;
}

class LocalLruCache {
  private readonly maxEntries: number;
  private readonly store = new Map<string, LruEntry<unknown>>();

  constructor(maxEntries = 500) {
    this.maxEntries = maxEntries;
  }

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    // Refresh recency
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlSeconds: number): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  deleteByPrefix(prefix: string): void {
    for (const key of Array.from(this.store.keys())) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __mzansiLruCache: LocalLruCache | undefined;
  // eslint-disable-next-line no-var
  var __mzansiRateBuckets: Map<string, number[]> | undefined;
}

const localLru = globalThis.__mzansiLruCache ?? new LocalLruCache(500);
globalThis.__mzansiLruCache = localLru;

const rateBuckets = globalThis.__mzansiRateBuckets ?? new Map<string, number[]>();
globalThis.__mzansiRateBuckets = rateBuckets;

const hasUpstash = Boolean(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
);

const upstashRedis = hasUpstash
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null;

const upstashRatelimit = upstashRedis
  ? new Ratelimit({
      redis: upstashRedis,
      limiter: Ratelimit.slidingWindow(60, "60 s"),
      analytics: false,
      prefix: "mzansicart:rl",
    })
  : null;

/**
 * Read-through cache backed by Upstash Redis in production and an in-memory
 * bounded LRU cache in local development.
 */
export async function withCache<T>(
  key: string,
  ttlSeconds: number,
  compute: () => Promise<T>
): Promise<T> {
  const namespacedKey = `mzansi:v1:${key}`;

  if (upstashRedis) {
    try {
      const cached = await upstashRedis.get<T>(namespacedKey);
      if (cached !== null && cached !== undefined) {
        return cached;
      }
    } catch {
      // Fall back to local LRU if Redis network call fails
    }
  }

  const localHit = localLru.get<T>(namespacedKey);
  if (localHit !== null) {
    return localHit;
  }

  const fresh = await compute();

  localLru.set(namespacedKey, fresh, ttlSeconds);
  if (upstashRedis) {
    try {
      await upstashRedis.set(namespacedKey, fresh, { ex: ttlSeconds });
    } catch {
      // Ignore transient cache write errors
    }
  }

  return fresh;
}

/**
 * Invalidates cached catalog / specials / product entries after price updates
 */
export async function invalidateCatalogCache(): Promise<void> {
  localLru.deleteByPrefix("mzansi:v1:");
}

/**
 * Sliding-window rate limiter (Upstash Redis with in-memory fallback)
 */
export async function checkRateLimit(
  identifier: string,
  maxRequests = 60,
  windowMs = 60_000
): Promise<{ allowed: boolean; remaining: number }> {
  if (upstashRatelimit) {
    try {
      const res = await upstashRatelimit.limit(identifier);
      return { allowed: res.success, remaining: res.remaining };
    } catch {
      // Fall through to local sliding window
    }
  }

  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateBuckets.get(identifier) ?? []).filter(
    (t) => t > cutoff
  );

  if (timestamps.length >= maxRequests) {
    rateBuckets.set(identifier, timestamps);
    return { allowed: false, remaining: 0 };
  }

  timestamps.push(now);
  rateBuckets.set(identifier, timestamps);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - timestamps.length),
  };
}
