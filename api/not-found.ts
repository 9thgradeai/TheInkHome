import { readFileSync } from "node:fs";
import path from "node:path";
import type { VercelRequest, VercelResponse } from "@vercel/node";

/**
 * Returns the branded 404 document with a real HTTP 404 status.
 *
 * Vercel's SPA fallback normally answers every unknown path with index.html and
 * HTTP 200, which makes soft-404s indexable. The routes in vercel.json send only
 * unmatched paths here after the known SPA routes have been handled.
 */

const FALLBACK_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, follow" />
<title>Page not found | The Ink Home</title></head>
<body style="background:#14161c;color:#f2ecdd;font-family:system-ui,sans-serif;padding:48px 20px;text-align:center">
<main style="max-width:34rem;margin:0 auto">
<p style="letter-spacing:.18em;text-transform:uppercase;font-size:11px;color:#e8b555">Not found</p>
<h1>This page has wandered off.</h1>
<p>The address may be out of date, or the story may have moved back to Medium.</p>
<p><a style="color:#e8b555" href="/">Back to the front page</a> · <a style="color:#e8b555" href="/stories">Browse the archive</a></p>
</main></body></html>`;

function load404(): string {
  try {
    return readFileSync(path.join(process.cwd(), "public", "404.html"), "utf8");
  } catch {
    return FALLBACK_HTML;
  }
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  res.setHeader("X-Robots-Tag", "noindex, follow");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).send("Method not allowed");
  }

  return res.status(404).send(load404());
}

export const maxDuration = 10;
