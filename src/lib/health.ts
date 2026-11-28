import { loadEnv } from "./env.js";

/**
 * Shared health report builder for the Express server and Vercel function.
 *
 * Only a minimal status is public. Operational detail (uptime, memory, cache
 * freshness, integration config) is returned solely when the caller presents
 * the `HEALTH_TOKEN` bearer token, so the endpoint is safe to expose publicly.
 */
export interface HealthInput {
  stories: number;
  lastSync: string | null;
  uptimeSeconds: number;
  memory: NodeJS.MemoryUsage;
}

export function isHealthAuthorized(headers: Record<string, string | string[] | undefined>): boolean {
  const env = loadEnv();
  if (!env.HEALTH_TOKEN) return false;
  const auth = headers["authorization"];
  const raw = Array.isArray(auth) ? auth[0] : auth;
  if (!raw) return false;
  return raw === `Bearer ${env.HEALTH_TOKEN}`;
}

export function buildHealthReport(input: HealthInput, detailed: boolean) {
  const base = {
    status: "ok" as const,
    timestamp: new Date().toISOString(),
  };

  if (!detailed) return base;

  const env = loadEnv();
  return {
    ...base,
    uptime: input.uptimeSeconds,
    memory: {
      rss: input.memory.rss,
      heapUsed: input.memory.heapUsed,
      heapTotal: input.memory.heapTotal,
    },
    environment: env.NODE_ENV,
    stories: input.stories,
    lastSync: input.lastSync,
    integrations: {
      ai: Boolean(env.GROQ_API_KEY),
      redis: Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN),
      healthToken: Boolean(env.HEALTH_TOKEN),
    },
  };
}
