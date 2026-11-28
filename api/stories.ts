import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getPublicationStories } from "../src/lib/api-server.js";
import { logError, logEvent, requestIdFrom } from "../src/lib/http-logger.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const requestId = requestIdFrom(req.headers as Record<string, string | string[] | undefined>);
  res.setHeader("x-request-id", requestId);
  res.setHeader("X-Content-Type-Options", "nosniff");

  const started = Date.now();
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { stories, source } = await getPublicationStories();
    res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
    logEvent("stories.served", { requestId, source, count: stories.length, durationMs: Date.now() - started });
    return res.status(200).json({ source, stories });
  } catch (error) {
    logError("stories.failed", error, { requestId, durationMs: Date.now() - started });
    res.setHeader("Cache-Control", "no-store");
    return res.status(500).json({ error: "Failed to load stories", requestId });
  }
}

export const maxDuration = 60;
