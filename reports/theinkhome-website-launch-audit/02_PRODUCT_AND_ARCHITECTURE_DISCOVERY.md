# 02 — Product & Architecture Discovery

## Product

The Ink Home — "Where Words Feel at Home" — is an **independent essay publication**. Original essays are published on Medium (`medium.com/the-ink-home`) and mirrored on this domain from Medium's public RSS feeds. Audience: readers of thoughtful essays on technology, culture, creativity, relationships, productivity and mental health, plus aspiring contributors.

**Features that actually exist:** story archive with client-side search (titles, bylines, topics, full text), story reading view with reading progress, like/save stored in localStorage, reading list, writer/editor profiles, About, Contact (mailto only), Editorial policy, Privacy, Terms, "The Desk" (local-only draft editor with Markdown/rich-text export), Ink Assistant (AI chat about the publication), RSS feed, `llms.txt`, sitemap, theme/paper-palette panel, Vercel Analytics (unconditional), Medium follow links.

**Features that do NOT exist:** user accounts, login, comments, newsletter subscription, contact form, payments, digital products, uploads, server-stored drafts. Requirements 17/18 must be scoped accordingly.

**Content model:** `Story { title, link, author, role, pubDate, categories[], description, content, cover, slug, avatar }`; `Author` from About data + feed authors. Categories come from RSS tags; no dedicated category routes exist. Author profiles exist at `/writer/<slug>`.

**Navigation:** header (Stories, Writers, The Desk, About, Contact), footer (Read / Write / Elsewhere + legal links), Medium links, RSS.

## Architecture

| Layer | Implementation |
|---|---|
| Frontend | React 19 + TypeScript + Vite 6, Tailwind CSS v4, Motion, lucide-react; custom minimal history router (`src/router.tsx`) |
| Rendering | SPA shell from `index.html`; Express dev server injects per-route head (`server.ts:182-298`); on Vercel, `vercel.json` rewrites all routes to `index.html` and `scripts/prerender.ts` writes 10 static story pages at build; head otherwise updated client-side (`src/lib/seo.ts`) |
| Backend | Express (`server.ts`, dev/self-host) and Vercel serverless functions (`api/*.ts`) sharing `src/lib/*` helpers |
| Data source | Medium RSS (`medium.com/feed/the-ink-home`) + per-tag feeds; `fast-xml-parser`; `rss2json.com` fallback; bundled last-known-good snapshot in `src/data/fallbackStories.ts`; optional Upstash Redis cache |
| AI | Groq API via `/api/ai`; server-side key; Zod validation; per-IP rate limit (Redis when configured, in-memory fallback) |
| Security libs | helmet (Express), zod, DOMPurify, express-rate-limit; headers declared in `vercel.json` |
| Analytics | `@vercel/analytics` React component (client), currently unconditional |
| Hosting | Vercel, custom domain via `public/CNAME`, HSTS from platform |
| Env vars | `GROQ_API_KEY`, `AI_MODEL`, `APP_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `HEALTH_TOKEN` — validated by `src/lib/env.ts`; no `.env` committed |

## Key architectural observations

1. `src/router.tsx` comment claims the "Express/Vercel layer already renders the right document head for each URL". This is only true for Express; on Vercel the catch-all route serves the same `index.html` for every non-prerendered path. Social crawlers therefore see generic homepage metadata for most stories.
2. `vercel.json` routes intercept static files: the catch-all `/((.*)) -> /index.html` shadows `robots.txt`, `theme.js`, etc. Static assets need explicit routes ahead of it.
3. Unknown routes cannot return a 404 status through a static SPA rewrite; a small serverless fallback is required for correct HTTP semantics.
4. Contact is `mailto:` only — no backend form endpoint exists, so form/spam requirements apply to the AI chat input and any future form, not to a nonexistent contact form.
5. Deployed production lags the repository (see baseline report), so live verification of new config requires an authorized deploy.
