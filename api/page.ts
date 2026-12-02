import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getPublicationStories } from "../src/lib/api-server.js";
import { FALLBACK_ABOUT } from "../src/data/fallbackAbout.js";

/**
 * Serves prerendered story/writer documents when available, otherwise falls
 * back to the SPA shell for resources that exist in the live archive, and a
 * real 404 for everything else.
 *
 * Top-level pages and static assets are routed directly by vercel.json and
 * never reach this function.
 */

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,200}$/;

function slugify(value: string): string {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function decodeSlug(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

function readIfExists(relative: string): string | null {
  try {
    const file = path.join(process.cwd(), relative);
    return existsSync(file) ? readFileSync(file, "utf8") : null;
  } catch {
    return null;
  }
}

function setSecurityHeaders(res: VercelResponse): void {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
}

async function contentExists(kind: "story" | "writer", slug: string): Promise<boolean> {
  if (kind === "writer") {
    const people = [...FALLBACK_ABOUT.editors, ...FALLBACK_ABOUT.writers];
    if (people.some((person) => slugify(person.name) === slug)) return true;
  }

  try {
    const { stories } = await getPublicationStories({ awaitEnrichment: true });
    if (kind === "story") return stories.some((story) => story.slug === slug);
    // The client derives a writer profile from every byline, so a writer URL is
    // valid when either the editorial roster or a live story author matches.
    return stories.some((story) => slugify(story.author) === slug);
  } catch {
    return false;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).send("Method not allowed");
  }

  const kind = typeof req.query.kind === "string" ? req.query.kind : "";
  const rawSlug = typeof req.query.slug === "string" ? req.query.slug : "";
  const slug = decodeSlug(rawSlug);

  if ((kind !== "story" && kind !== "writer") || !SLUG_PATTERN.test(slug)) {
    return sendNotFound(res);
  }

  const prerendered = readIfExists(path.join("dist", kind, slug, "index.html"));
  if (prerendered) {
    res.setHeader("Cache-Control", "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400");
    return req.method === "HEAD" ? res.status(200).end() : res.status(200).send(prerendered);
  }

  const exists = await contentExists(kind, slug);
  if (exists) {
    const shell = readIfExists("dist/index.html");
    if (shell) {
      res.setHeader("Cache-Control", "public, max-age=300, s-maxage=600, stale-while-revalidate=86400");
      return req.method === "HEAD" ? res.status(200).end() : res.status(200).send(shell);
    }
  }

  return sendNotFound(res);
}

function sendNotFound(res: VercelResponse) {
  const html = readIfExists("public/404.html") ?? readIfExists("dist/404.html");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("X-Robots-Tag", "noindex, follow");
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  return res.status(404).send(html ?? "Page not found");
}

export const maxDuration = 30;
