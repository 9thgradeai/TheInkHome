import { getPublicationStories } from "./api-server.js";
import { FALLBACK_ABOUT } from "../data/fallbackAbout.js";

/**
 * Sitemap for crawlers.
 *
 * Only public, indexable routes belong here. `/saved` and `/desk` are local-only
 * tools (drafts and saved stories never leave the browser) and are intentionally
 * excluded. Story and writer URLs come from the live archive so new eligible
 * pages appear without a redeploy. `lastmod` is emitted only when a real source
 * date exists — we never stamp every URL with today's date.
 */
const SITE_URL = "https://theinkhome.live";

const STATIC_PATHS = [
  "/",
  "/stories",
  "/writers",
  "/about",
  "/contact",
  "/editorial",
  "/privacy",
  "/terms",
] as const;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function slugify(value: string): string {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function isoDate(value: string): string | null {
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return null;
  return new Date(timestamp).toISOString().slice(0, 10);
}

interface Entry {
  path: string;
  lastmod?: string;
}

export async function buildSitemap(): Promise<string> {
  const entries: Entry[] = STATIC_PATHS.map((route) => ({ path: route }));
  const seen = new Set(entries.map((entry) => entry.path));

  try {
    // The sitemap must describe the full archive, not just whatever 10-item
    // page-level cache happens to be warm. Force a fresh enriched read so a
    // crawler never receives a partial story/writer list. The route is cached
    // at the edge for an hour, so this does not hit Medium on every request.
    const { stories } = await getPublicationStories({ force: true, awaitEnrichment: true });
    for (const story of stories) {
      if (!story.slug || seen.has(`/story/${story.slug}`)) continue;
      const path = `/story/${encodeURIComponent(story.slug)}`;
      seen.add(path);
      entries.push({ path, lastmod: isoDate(story.pubDate) ?? undefined });
    }

    for (const story of stories) {
      const slug = slugify(story.author);
      if (!slug || seen.has(`/writer/${slug}`)) continue;
      seen.add(`/writer/${slug}`);
      entries.push({ path: `/writer/${slug}` });
    }

    // The editorial roster has a prerendered profile even before a byline
    // appears in the live feed, so list those pages too.
    for (const person of [...FALLBACK_ABOUT.editors, ...FALLBACK_ABOUT.writers]) {
      const slug = slugify(person.name);
      if (!slug || seen.has(`/writer/${slug}`)) continue;
      seen.add(`/writer/${slug}`);
      entries.push({ path: `/writer/${slug}` });
    }
  } catch {
    // The static routes still make a valid sitemap when the feed is unreachable.
  }

  const body = entries
    .map((entry) => {
      const lastmod = entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : "";
      return `  <url>\n    <loc>${escapeXml(`${SITE_URL}${entry.path}`)}</loc>${lastmod}\n  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
