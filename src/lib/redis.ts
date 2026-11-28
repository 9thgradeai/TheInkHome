import { Redis } from "@upstash/redis";
import { hasRedis, loadEnv } from "./env.js";

/**
 * Optional Upstash Redis integration.
 *
 * Everything here degrades gracefully: when the credentials are absent (local
 * dev, tests) the callers fall back to in-process behaviour. This keeps a single
 * code path while letting production share rate-limit counters and the content
 * cache across serverless instances.
 */
let client: Redis | null = null;

export function getRedis(): Redis | null {
  if (!hasRedis()) return null;
  if (!client) {
    const env = loadEnv();
    client = new Redis({
      url: env.UPSTASH_REDIS_REST_URL as string,
      token: env.UPSTASH_REDIS_REST_TOKEN as string,
    });
  }
  return client;
}

/**
 * Distributed fixed-window counter.
 * Returns `null` when Redis is not configured so callers can fall back.
 */
export async function incrementWindow(
  key: string,
  windowSeconds: number,
): Promise<{ allowed: boolean; count: number } | null> {
  const redis = getRedis();
  if (!redis) return null;
  const windowId = Math.floor(Date.now() / (windowSeconds * 1000));
  const redisKey = `rl:${key}:${windowId}`;
  try {
    const count = await redis.incr(redisKey);
    if (count === 1) await redis.expire(redisKey, windowSeconds);
    return { allowed: true, count };
  } catch {
    return null;
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const redis = getRedis();
  if (!redis) return null;
  try {
    return (await redis.get<T>(key)) ?? null;
  } catch {
    return null;
  }
}

export async function cacheSet<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.set(key, value, { ex: ttlSeconds });
  } catch {
    /* cache is best-effort */
  }
}
