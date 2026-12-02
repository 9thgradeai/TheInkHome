import type { Story } from "../types.js";
import { FALLBACK_STORIES } from "../data/fallbackStories.js";
import { cacheGet, cacheSet } from "./redis.js";
import { XMLParser } from "fast-xml-parser";

/**
 * Server-side content pipeline for The Ink Home.
 *
 * Single source of truth for fetching, parsing and caching the publication's
 * Medium RSS feed. Shared by the Express dev/prod server (`server.ts`) and the
 * Vercel serverless functions (`api/*`).
 *
 * NOTE: every relative import in this module graph MUST use the emitted `.js`
 * extension (even though the source is `.ts`). Vercel transpiles each function
 * and its traced dependencies to `.js` and keeps import specifiers verbatim, so
 * a `.ts` specifier would survive into runtime and throw ERR_MODULE_NOT_FOUND.
 */

export const PUBLICATION_FEED = "https://medium.com/feed/the-ink-home";
export const MAX_STORIES = 50;

const CACHE_TTL_MS = 10 * 60 * 1000;
const REDIS_CACHE_KEY = "publication:stories:v1";
const SNAPSHOT_RETRY_MS = 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;
const RSS2JSON_TIMEOUT_MS = 8000;
const TAG_FEED_TIMEOUT_MS = 10000;
const MAX_TAG_FEEDS = 10;
const TAG_CONCURRENCY = 8;
const TAG_DELAY_MS = 50;

// Vercel freezes a function as soon as the response is sent, so fire-and-forget
// work does not reliably finish there. On serverless we await enrichment within
// a bounded budget instead; self-hosted Express keeps doing it in the background.
const IS_SERVERLESS = Boolean(process.env.VERCEL);
const USER_AGENT =
  "Mozilla/5.0 (compatible; TheInkHome/1.0; +https://theinkhome.live) AppleWebKit/537.36 (KHTML, like Gecko)";

type CacheEntry = { stories: Story[]; fetchedAt: number; source: string };

let cache: CacheEntry | null = null;
let inFlight: Promise<CacheEntry> | null = null;

const PRESET_COVERS = [
  "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1614741118887-7a4ee193a5fa?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80",
];

export function djb2Hash(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash << 5) + hash + str.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash);
}

function pickCover(seed: string, content: string): string {
  const imgMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch && imgMatch[1]) return imgMatch[1];
  return PRESET_COVERS[djb2Hash(seed) % PRESET_COVERS.length];
}

function slugFromLink(link: string, title: string): string {
  let slug = "";
  if (link) {
    const parts = link.split("/");
    const lastPart = parts[parts.length - 1];
    slug = lastPart ? lastPart.split("?")[0] : "";
  }
  if (!slug) {
    slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }
  return slug;
}

function snippetFrom(content: string): string {
  const text = content
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= 180) return text;
  return `${text.slice(0, 180).trimEnd()}...`;
}

async function fetchWithTimeout(url: string, timeout = FETCH_TIMEOUT_MS): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/rss+xml, application/xml, text/xml, */*",
        "User-Agent": USER_AGENT,
      },
    });
    clearTimeout(timer);
    return response;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

/**
 * Parses a Medium RSS document into normalized stories.
 *
 * Uses fast-xml-parser (namespace-aware, handles CDATA and malformed markup)
 * rather than hand-rolled regex, which is both safer and easier to maintain.
 */
const rssParser = new XMLParser({
  ignoreAttributes: false,
  removeNSPrefix: true,
  trimValues: true,
  parseTagValue: false,
  isArray: (name) => name === "item" || name === "category",
});

function asText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (value && typeof value === "object" && "#text" in (value as Record<string, unknown>)) {
    return asText((value as Record<string, unknown>)["#text"]);
  }
  return "";
}

export function parseMediumRSS(xmlText: string): Story[] {
  let parsed: Record<string, unknown>;
  try {
    parsed = rssParser.parse(xmlText) as Record<string, unknown>;
  } catch {
    return [];
  }

  const channel = (parsed?.rss as Record<string, unknown>)?.channel as Record<string, unknown> | undefined;
  const rawItems = channel?.item;
  const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];

  return items.map((raw): Story => {
    const item = raw as Record<string, unknown>;
    const title = asText(item.title).trim() || "Untitled Story";
    const link = asText(item.link).trim();

    const categoryValue = item.category;
    const categoryList = Array.isArray(categoryValue) ? categoryValue : categoryValue ? [categoryValue] : [];
    const categories: string[] = [];
    for (const entry of categoryList) {
      const value = asText(entry).trim();
      if (value && !categories.includes(value)) categories.push(value);
    }
    if (categories.length === 0) categories.push("Editorial");

    const content = asText(item.encoded).trim() || asText(item.description).trim();
    const author = asText(item.creator).trim() || "The Ink Home";
    const pubDate = asText(item.pubDate).trim() || new Date().toUTCString();

    return {
      title,
      link,
      author,
      role: "",
      pubDate,
      categories,
      description: snippetFrom(content),
      content,
      cover: pickCover(title, content),
      slug: slugFromLink(link, title),
      avatar: "",
    };
  });
}

/** Normalizes an rss2json.com item payload into the same Story shape. */
export function transformRSSItems(items: unknown): Story[] {
  return (Array.isArray(items) ? items : []).map((item: any): Story => {
    const content = item?.content || item?.description || "";
    const title = item?.title || "Untitled Story";
    const link = item?.link || "";
    const author = item?.author || item?.creator || "The Ink Home";

    return {
      title,
      link,
      author,
      role: "",
      pubDate: item?.pubDate || new Date().toUTCString(),
      categories: Array.isArray(item?.categories) && item.categories.length > 0 ? item.categories : ["Editorial"],
      description: snippetFrom(content),
      content,
      cover: pickCover(title, content),
      slug: slugFromLink(link, title),
      avatar: "",
    };
  });
}

async function fetchDirect(url: string): Promise<Story[]> {
  const response = await fetchWithTimeout(url);
  if (!response) return [];
  if (!response.ok) return [];
  const parsed = parseMediumRSS(await response.text());
  return parsed.length > 0 ? parsed : [];
}

async function fetchViaRss2Json(url: string): Promise<Story[]> {
  const endpoint = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(url)}`;
  const response = await fetchWithTimeout(endpoint, RSS2JSON_TIMEOUT_MS);
  if (!response) return [];
  if (!response.ok) return [];
  const payload = await response.json();
  if (payload?.status !== "ok" || !Array.isArray(payload.items) || payload.items.length === 0) {
    return [];
  }
  return transformRSSItems(payload.items);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
  delayMs = 0,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      results[index] = await fn(items[index]);
      if (delayMs > 0) await sleep(delayMs);
    }
  });
  await Promise.all(workers);
  return results;
}

/**
 * Medium's publication feed is capped at 10 items. To surface a fuller archive
 * we also pull the publication's per-tag feeds (each capped at ~10) and merge
 * them. Failures are tolerated per-tag.
 */
async function fetchTagFeeds(mainStories: Story[]): Promise<Story[]> {
  const tags = Array.from(
    new Set(
      mainStories
        .flatMap((story) => story.categories)
        .map((tag) => tag.trim().toLowerCase())
        .filter((tag) => tag.length > 1 && tag.length < 40 && tag !== "the-ink-home" && tag !== "editorial"),
    ),
  ).slice(0, MAX_TAG_FEEDS);

  if (tags.length === 0) return [];

  try {
    const batches = await Promise.race([
      mapWithConcurrency(
        tags,
        TAG_CONCURRENCY,
        async (tag) => {
          const url = `${PUBLICATION_FEED}/tagged/${encodeURIComponent(tag)}`;
          const direct = await fetchDirect(url);
          if (direct.length > 0) return direct;
          // Medium rate-limits (429) bursts from shared hosting IPs. The
          // rss2json mirror still returns tag feeds, so the archive can be
          // completed instead of silently collapsing to the latest 10.
          try {
            return await fetchViaRss2Json(url);
          } catch {
            return [] as Story[];
          }
        },
        TAG_DELAY_MS,
      ),
      sleep(TAG_FEED_TIMEOUT_MS).then(() => [] as Story[]),
    ]);
    return batches.flat();
  } catch {
    return [];
  }
}

function normalize(stories: Story[]): Story[] {
  const seen = new Set<string>();
  const merged: Story[] = [];

  for (const story of stories) {
    const key = story.slug || story.link || story.title;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push({
      ...story,
      link: (story.link || "").split("?")[0],
      categories: (Array.isArray(story.categories) ? story.categories : [])
        .filter((c) => typeof c === "string" && c.trim().length > 0 && c.toLowerCase() !== "the-ink-home")
        .slice(0, 5),
    });
  }

  merged.sort((a, b) => Date.parse(b.pubDate) - Date.parse(a.pubDate));
  return merged.slice(0, MAX_STORIES);
}

function lastKnownGood(source: string): CacheEntry | null {
  const bundled = normalize(FALLBACK_STORIES);
  if (bundled.length === 0) return null;
  return { stories: bundled, fetchedAt: Date.now(), source };
}

async function loadFeed(awaitEnrichment = false): Promise<CacheEntry> {
  let direct: Story[] = [];
  try {
    direct = await fetchDirect(PUBLICATION_FEED);
  } catch {
    direct = [];
  }

  if (direct.length > 0) {
    if (IS_SERVERLESS || awaitEnrichment) {
      // Await enrichment within a bounded budget so cold serverless responses
      // (and build-time prerendering) still surface the full archive rather
      // than only the latest 10 items.
      const tagged = await fetchTagFeeds(direct);
      return { stories: normalize([...direct, ...tagged]), fetchedAt: Date.now(), source: "medium-rss" };
    }

    // Self-hosted: return the direct feed immediately so the response is fast.
    // Tag feeds enrich the cache asynchronously for subsequent requests.
    void fetchTagFeeds(direct).then((tagged) => {
      const merged = normalize([...direct, ...tagged]);
      cache = { stories: merged, fetchedAt: Date.now(), source: "medium-rss" };
    });
    return { stories: normalize(direct), fetchedAt: Date.now(), source: "medium-rss" };
  }

  try {
    const viaProxy = await fetchViaRss2Json(PUBLICATION_FEED);
    if (viaProxy.length > 0) {
      if (IS_SERVERLESS || awaitEnrichment) {
        const tagged = await fetchTagFeeds(viaProxy);
        return {
          stories: normalize([...viaProxy, ...tagged]),
          fetchedAt: Date.now(),
          source: "rss2json",
        };
      }
      return { stories: normalize(viaProxy), fetchedAt: Date.now(), source: "rss2json" };
    }
  } catch {
    /* fall through to stale cache */
  }

  if (cache) return { ...cache, source: `${cache.source}-stale` };

  // Every live source failed: serve the last-known-good snapshot of real
  // published stories so the archive is never empty on production.
  const snapshot = lastKnownGood("snapshot");
  if (snapshot) return snapshot;

  return { stories: [], fetchedAt: Date.now(), source: "unavailable" };
}

/**
 * Returns the publication stories, using a per-process TTL cache and
 * request de-duplication so concurrent callers only trigger one fetch.
 */
export async function getPublicationStories(
  options: { force?: boolean; awaitEnrichment?: boolean } = {},
): Promise<{
  stories: Story[];
  source: string;
}> {
  if (!options.force && cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return { stories: cache.stories, source: cache.source };
  }

  // Cross-instance cache: on a cold serverless instance this restores the last
  // good snapshot without hitting Medium, and shares fresh results between
  // concurrent instances.
  if (!options.force) {
    const shared = await cacheGet<CacheEntry>(REDIS_CACHE_KEY);
    if (shared && Array.isArray(shared.stories) && shared.stories.length > 0) {
      cache = shared;
      return { stories: shared.stories, source: shared.source };
    }
  }

  if (!inFlight) {
    inFlight = loadFeed(options.awaitEnrichment)
      .then((entry) => {
        if (entry.stories.length > 0) {
          // A snapshot is a safety net, not fresh content: retry the live feed
          // soon instead of pinning the fallback for the full cache window.
          const ageShift = entry.source === "snapshot" ? CACHE_TTL_MS - SNAPSHOT_RETRY_MS : 0;
          cache = { ...entry, fetchedAt: Date.now() - ageShift };
          if (entry.source !== "snapshot") {
            void cacheSet(REDIS_CACHE_KEY, cache, Math.floor(CACHE_TTL_MS / 1000));
          }
        }
        return entry;
      })
      .finally(() => {
        inFlight = null;
      });
  }

  const entry = await inFlight;
  return { stories: entry.stories, source: entry.source };
}

/** Test hook: clears the module-level cache. */
export function __clearStoryCache(): void {
  cache = null;
  inFlight = null;
}

/** Seeds the cache (used by the Express server to restore a disk snapshot). */
export function primePublicationCache(stories: Story[], source = "primed"): void {
  if (!Array.isArray(stories) || stories.length === 0) return;
  cache = { stories: normalize(stories), fetchedAt: Date.now(), source };
}

/** Returns the current cache snapshot, if any. */
export function getCachedPublication(): CacheEntry | null {
  return cache ? { ...cache } : null;
}
