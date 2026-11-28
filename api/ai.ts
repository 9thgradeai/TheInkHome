import type { VercelRequest, VercelResponse } from "@vercel/node";
import { runInkAssistant, getClientIp } from "../src/lib/ai-server.js";
import { logError, logEvent, requestIdFrom } from "../src/lib/http-logger.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const requestId = requestIdFrom(req.headers as Record<string, string | string[] | undefined>);
  res.setHeader("x-request-id", requestId);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");

  const started = Date.now();
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const result = await runInkAssistant({
      body: req.body,
      ip: getClientIp(req.headers as Record<string, string | string[] | undefined>),
    });
    logEvent("ai.served", { requestId, status: result.status, durationMs: Date.now() - started });
    return res.status(result.status).json(result.body);
  } catch (error) {
    logError("ai.failed", error, { requestId, durationMs: Date.now() - started });
    return res.status(500).json({ error: "The assistant is unavailable.", requestId });
  }
}

export const maxDuration = 60;
