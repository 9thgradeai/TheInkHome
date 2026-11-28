import { z } from "zod";

/**
 * Runtime environment validation.
 *
 * Fails fast at startup when a required variable is missing or malformed, so a
 * misconfigured deploy surfaces immediately instead of at the first request.
 * Optional integrations (Redis, AI) stay optional: their absence degrades the
 * feature rather than crashing the site.
 */
const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  GROQ_API_KEY: z.string().min(1).optional(),
  AI_MODEL: z.string().min(1).optional(),
  APP_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  HEALTH_TOKEN: z.string().min(1).optional(),
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | null = null;

export function loadEnv(): Env {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  cached = parsed.data;
  return cached;
}

/** True when both Upstash credentials are present. */
export function hasRedis(): boolean {
  const env = loadEnv();
  return Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN);
}
