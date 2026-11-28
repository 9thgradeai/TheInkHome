import type { VercelRequest, VercelResponse } from "@vercel/node";
import { buildSitemap } from "../src/lib/sitemap.js";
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
    const xml = await buildSitemap();
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    logEvent("sitemap.served", { requestId, durationMs: Date.now() - started });
    return res.status(200).send(xml);
  } catch (error) {
    logError("sitemap.failed", error, { requestId, durationMs: Date.now() - started });
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(500).send("Sitemap unavailable");
  }
}

export const maxDuration = 30;
