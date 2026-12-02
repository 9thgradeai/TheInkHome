import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getPublicationStories } from "../src/lib/api-server.ts";
import { FALLBACK_ABOUT } from "../src/data/fallbackAbout.ts";
import { FALLBACK_STORIES } from "../src/data/fallbackStories.ts";
import type { Story } from "../src/types.ts";

/**
 * Static prerender for crawler-visible metadata.
 *
 * The client is a SPA, so social crawlers would otherwise see the homepage head
 * for every URL. This script writes one HTML document per public route with a
 * unique title, description, canonical, Open Graph block and JSON-LD. The
 * client hydrates over the same markup.
 */

const DIST_DIR = path.resolve(process.cwd(), "dist");
const SITE_URL = "https://theinkhome.live";
const SITE_NAME = "The Ink Home";
const DEFAULT_IMAGE = `${SITE_URL}/assets/og-image.jpg`;
const CACHE_FILE = path.resolve(process.cwd(), ".cache", "publication.json");

interface PageMeta {
  path: string;
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article" | "profile";
  robots?: string;
  article?: { publishedTime: string; author: string };
  jsonLd?: unknown;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function slugify(value: string): string {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function setMeta(html: string, attribute: "name" | "property", key: string, content: string): string {
  const escaped = escapeHtml(content);
  const pattern = new RegExp(`<meta\\s+${attribute}="${key}"\\s+content="[^"]*"\\s*/>`, "i");
  const tag = `<meta ${attribute}="${key}" content="${escaped}" />`;
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace("</head>", `    ${tag}\n  </head>`);
}

function removeMeta(html: string, attribute: "name" | "property", key: string): string {
  const pattern = new RegExp(`\\s*<meta\\s+${attribute}="${key}"\\s+content="[^"]*"\\s*/>`, "i");
  return html.replace(pattern, "");
}

function setCanonical(html: string, url: string): string {
  const pattern = /<link rel="canonical" href="[^"]*" \/>/i;
  const tag = `<link rel="canonical" href="${escapeHtml(url)}" />`;
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace("</head>", `    ${tag}\n  </head>`);
}

function setTitle(html: string, title: string): string {
  return html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
}

function setJsonLd(html: string, data: unknown): string {
  const block = `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
  const pattern = /<script type="application\/ld\+json">[\s\S]*?<\/script>/i;
  if (pattern.test(html)) return html.replace(pattern, block);
  return html.replace("</head>", `    ${block}\n  </head>`);
}

function renderPage(template: string, meta: PageMeta): string {
  const fullTitle = meta.title.endsWith(SITE_NAME) ? meta.title : `${meta.title} | ${SITE_NAME}`;
  const url = `${SITE_URL}${meta.path}`;
  const image = meta.image || DEFAULT_IMAGE;
  const imageAlt = meta.imageAlt || fullTitle;
  let html = setTitle(template, fullTitle);
  html = setMeta(html, "name", "description", meta.description);
  html = setMeta(html, "name", "robots", meta.robots || "index, follow, max-image-preview:large");
  html = setMeta(html, "property", "og:title", fullTitle);
  html = setMeta(html, "property", "og:description", meta.description);
  html = setMeta(html, "property", "og:url", url);
  html = setMeta(html, "property", "og:image", image);
  html = setMeta(html, "property", "og:image:alt", imageAlt);
  // The branded social card is a known 1200×630 JPEG. Story covers and writer
  // avatars come from Medium with variable dimensions, so claiming the card's
  // dimensions for them would be wrong.
  if (image === DEFAULT_IMAGE) {
    html = setMeta(html, "property", "og:image:width", "1200");
    html = setMeta(html, "property", "og:image:height", "630");
  } else {
    html = removeMeta(html, "property", "og:image:width");
    html = removeMeta(html, "property", "og:image:height");
  }
  html = setMeta(html, "property", "og:type", meta.type || "website");
  html = setMeta(html, "property", "og:site_name", SITE_NAME);
  html = setMeta(html, "property", "og:locale", "en_US");
  html = setMeta(html, "name", "twitter:card", "summary_large_image");
  html = setMeta(html, "name", "twitter:title", fullTitle);
  html = setMeta(html, "name", "twitter:description", meta.description);
  html = setMeta(html, "name", "twitter:image", image);
  html = setMeta(html, "name", "twitter:image:alt", imageAlt);

  if (meta.article) {
    html = setMeta(html, "name", "author", meta.article.author);
    html = setMeta(html, "property", "article:published_time", meta.article.publishedTime);
  }
  if (meta.jsonLd) html = setJsonLd(html, meta.jsonLd);
  return setCanonical(html, url);
}

function writePage(relativeDir: string, html: string): void {
  const dir = path.join(DIST_DIR, relativeDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "index.html"), html, "utf8");
}

function storySlug(story: Story): string {
  return story.slug || slugify(story.title);
}

async function readStories(): Promise<Story[]> {
  // Await the tag-feed enrichment so the build prerenders the whole archive,
  // not just the latest 10 items in Medium's main publication feed. Medium's
  // tag endpoints are occasionally slow enough to hit the enrichment budget,
  // which would silently ship a 10-story build, so retry before falling back.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const { stories } = await getPublicationStories({ force: true, awaitEnrichment: true });
      if (stories.length > 10) return stories;
      if (stories.length > 0 && attempt === 2) return stories;
    } catch {
      /* retry, then fall through to the build-time snapshot */
    }
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  try {
    if (existsSync(CACHE_FILE)) {
      const cached = JSON.parse(readFileSync(CACHE_FILE, "utf8")) as { stories?: Story[] };
      if (Array.isArray(cached.stories) && cached.stories.length > 0) return cached.stories;
    }
  } catch {
    /* fall back to the bundled snapshot */
  }
  return FALLBACK_STORIES;
}

function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/assets/icon-512.png`,
    sameAs: ["https://medium.com/the-ink-home"],
    description:
      "An independent publication of essays on technology, culture, creativity, relationships and the quiet parts of being human.",
  };
}

function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/stories?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

function breadcrumbLd(trail: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

const STATIC_PAGES: Array<Omit<PageMeta, "path"> & { path: string; dir: string }> = [
  {
    path: "/stories",
    dir: "stories",
    title: "Stories",
    description:
      "Every essay in The Ink Home — searchable across titles, bylines, topics and full text.",
    jsonLd: [websiteLd(), breadcrumbLd([{ name: "Home", path: "/" }, { name: "Stories", path: "/stories" }])],
  },
  {
    path: "/writers",
    dir: "writers",
    title: "Writers",
    description: "Meet the writers and editors behind The Ink Home.",
    jsonLd: [websiteLd(), breadcrumbLd([{ name: "Home", path: "/" }, { name: "Writers", path: "/writers" }])],
  },
  {
    path: "/about",
    dir: "about",
    title: "About",
    description: "What The Ink Home publishes, who edits it, and how to submit your writing.",
    jsonLd: [websiteLd(), breadcrumbLd([{ name: "Home", path: "/" }, { name: "About", path: "/about" }])],
  },
  {
    path: "/contact",
    dir: "contact",
    title: "Contact",
    description:
      "Pitch a story, send a correction, or say hello to the editors of The Ink Home.",
    jsonLd: [organizationLd(), breadcrumbLd([{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }])],
  },
  {
    path: "/editorial",
    dir: "editorial",
    title: "Editorial policy",
    description: "How The Ink Home chooses, edits and credits what it publishes.",
    jsonLd: [websiteLd(), breadcrumbLd([{ name: "Home", path: "/" }, { name: "Editorial policy", path: "/editorial" }])],
  },
  {
    path: "/privacy",
    dir: "privacy",
    title: "Privacy",
    description:
      "What The Ink Home stores in your browser, what our analytics measure, and the choices you have.",
    jsonLd: [websiteLd(), breadcrumbLd([{ name: "Home", path: "/" }, { name: "Privacy", path: "/privacy" }])],
  },
  {
    path: "/terms",
    dir: "terms",
    title: "Terms",
    description: "The terms that govern reading, sharing and submitting work to The Ink Home.",
    jsonLd: [websiteLd(), breadcrumbLd([{ name: "Home", path: "/" }, { name: "Terms", path: "/terms" }])],
  },
  {
    path: "/desk",
    dir: "desk",
    title: "The Desk",
    description: "A local-first drafting space for preparing work before it goes out.",
    robots: "noindex, follow",
  },
  {
    path: "/saved",
    dir: "saved",
    title: "Reading list",
    description: "Stories you saved or liked, kept on this device.",
    robots: "noindex, follow",
  },
];

async function main(): Promise<void> {
  const template = readFileSync(path.join(DIST_DIR, "index.html"), "utf8");
  const stories = await readStories();

  for (const page of STATIC_PAGES) {
    writePage(page.dir, renderPage(template, page));
  }

  const seenStories = new Set<string>();
  let storyCount = 0;
  for (const story of stories) {
    const slug = storySlug(story);
    if (!slug || seenStories.has(slug)) continue;
    seenStories.add(slug);

    const description = (story.description || "A story from The Ink Home.")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 160);
    const published = new Date(story.pubDate);
    const publishedIso = Number.isNaN(published.getTime()) ? undefined : published.toISOString();
    const image = story.cover || DEFAULT_IMAGE;

    writePage(
      path.join("story", slug),
      renderPage(template, {
        path: `/story/${slug}`,
        title: `${story.title} — ${SITE_NAME}`,
        description,
        image,
        imageAlt: story.cover ? `Cover image for “${story.title}”` : undefined,
        type: "article",
        article: {
          publishedTime: publishedIso || "",
          author: story.author,
        },
        jsonLd: [
          organizationLd(),
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: story.title,
            description,
            image,
            url: `${SITE_URL}/story/${slug}`,
            mainEntityOfPage: `${SITE_URL}/story/${slug}`,
            ...(publishedIso ? { datePublished: publishedIso } : {}),
            author: { "@type": "Person", name: story.author },
            publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
          },
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Stories", path: "/stories" },
            { name: story.title, path: `/story/${slug}` },
          ]),
        ],
      }),
    );
    storyCount += 1;
  }

  // Writer pages must cover the editorial roster *and* every live byline, since
  // the sitemap and the client both derive profiles from story authors.
  const people = new Map<string, { name: string; role: string; bio?: string; avatar?: string }>();
  for (const person of [...FALLBACK_ABOUT.editors, ...FALLBACK_ABOUT.writers]) {
    const slug = slugify(person.name);
    if (!slug || people.has(slug)) continue;
    people.set(slug, {
      name: person.name,
      role: person.role || "Contributor",
      bio: person.bio,
      avatar: person.avatar,
    });
  }
  for (const story of stories) {
    const slug = slugify(story.author);
    if (!slug || people.has(slug)) continue;
    people.set(slug, {
      name: story.author,
      role: story.role || "Contributor",
      avatar: story.avatar || undefined,
    });
  }

  let writerCount = 0;
  for (const [slug, person] of people) {
    writePage(
      path.join("writer", slug),
      renderPage(template, {
        path: `/writer/${slug}`,
        title: `${person.name} — Writer at ${SITE_NAME}`,
        description: person.bio || `Stories by ${person.name} at The Ink Home.`,
        image: person.avatar || DEFAULT_IMAGE,
        imageAlt: person.avatar ? `Portrait of ${person.name}` : undefined,
        type: "profile",
        jsonLd: [
          organizationLd(),
          {
            "@context": "https://schema.org",
            "@type": "Person",
            name: person.name,
            description: person.bio || undefined,
            image: person.avatar || undefined,
            url: `${SITE_URL}/writer/${slug}`,
            worksFor: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
          },
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Writers", path: "/writers" },
            { name: person.name, path: `/writer/${slug}` },
          ]),
        ],
      }),
    );
    writerCount += 1;
  }

  console.log(
    `Prerendered ${STATIC_PAGES.length} static pages, ${storyCount} story pages and ${writerCount} writer pages into dist`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
