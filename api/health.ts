import type { VercelRequest, VercelResponse } from "@vercel/node";
import { buildHealthReport, isHealthAuthorized } from "../src/lib/health.js";
import { requestIdFrom } from "../src/lib/http-logger.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const requestId = requestIdFrom(req.headers as Record<string, string | string[] | undefined>);
  res.setHeader("x-request-id", requestId);

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  const detailed = isHealthAuthorized(req.headers as Record<string, string | string[] | undefined>);

  return res.status(200).json(
    buildHealthReport(
      {
        stories: 0,
        lastSync: null,
        uptimeSeconds: process.uptime(),
        memory: process.memoryUsage(),
      },
      detailed,
    ),
  );
}

export const maxDuration = 10;
