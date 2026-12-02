# The Ink Home — Baseline Audit (pre-change)

**Date:** 2026-12-02
**Scope:** live site `https://theinkhome.live/` plus repository at `main` (`f37082f`)
**Method:** live HTTP probes, repository inspection, Lighthouse 12 (headless Chrome, mobile emulation)
**Detailed report:** [`reports/theinkhome-website-launch-audit/01_BASELINE_AUDIT.md`](reports/theinkhome-website-launch-audit/01_BASELINE_AUDIT.md)

## What the product actually is

The Ink Home is an **independent essay publication** (published on Medium, mirrored on this domain). It is not a shop, a blog engine with accounts, or a comment platform. It has: a story archive with search and local "saved/liked" lists, writer/editor profiles, About/Contact/Editorial/Privacy/Terms pages, a local-only drafting tool ("The Desk"), an AI "Ink Assistant" (Groq proxy), RSS feed, and Vercel Analytics. There are **no user accounts, no newsletter form, no contact form, no comments, no payments**. Contact is `mailto:`.

## Baseline scores (live homepage, Lighthouse mobile)

| Category | Score |
|---|---:|
| Performance | 44 |
| Accessibility | 97 |
| Best Practices | 73 |
| SEO | 92 |

FCP 1.3 s · LCP 10.2 s · TBT 430 ms · CLS 0.40 · TTFB 70 ms. These are lab measurements, not field data.

## Top findings (severity ordered)

| # | Severity | Finding | Evidence |
|---|---|---|---|
| 1 | Critical | `/robots.txt` returns the SPA `index.html` with HTTP 200 and `text/html`; bots get no directives. | `curl` response body starts `<!doctype html>`; Lighthouse fails `robots-txt`. |
| 2 | Critical | Unknown paths return **200** with the SPA shell instead of a real 404. | `GET /nonexistent-page-xyz` → 200, 3215 bytes, `text/html`. |
| 3 | High | `/theme.js` also returns the SPA HTML → `SyntaxError: Unexpected token '<'` in every page load. | Lighthouse `errors-in-console`; live `curl` body is HTML. |
| 4 | High | Vercel Analytics is rendered unconditionally; no cookie consent UI exists. | `src/App.tsx:293` `<Analytics />`; no consent component in repo. |
| 5 | High | Security headers in `vercel.json` are **not present in production** (deployed config appears older than the repo). | Live response has only HSTS; no CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy. |
| 6 | High | LCP 10.2 s and CLS 0.40. Biggest assets: 4,000×4,000 logo (1.0 MB) shown at 36 px, a 1.27 MB Medium cover PNG, footer shift. | Lighthouse `image-delivery-insight`, `layout-shifts`. |
| 7 | Medium | Sitemap includes local/private routes (`/saved`, `/desk`) and uses today's date as `lastmod` for every URL (fabricated). | live `/sitemap.xml`, `src/lib/sitemap.ts:11-21,41`. |
| 8 | Medium | Contrast failures on decorative hero word spans, monogram avatars; accessible-name/visible-text mismatch on logo and AI launcher buttons. | Lighthouse `color-contrast`, `label-content-name-mismatch`. |
| 9 | Medium | Third-party cookie `_cfuvid` set by Medium CDN images; no privacy disclosure of this in current Privacy page. | Lighthouse `third-party-cookies`. |
| 10 | Medium | Only 10 story pages are static-prerendered; crawlers/social preview bots cannot read client-injected per-story metadata on the rest. | `scripts/prerender.ts:87`. |
| 11 | Low | Story `<img>` elements lack explicit `width`/`height`; author avatars lack dimensions. | `src/components/StoryCover.tsx:71-83`, `AuthorAvatar.tsx:54-63`. |
| 12 | Info | No secrets found in tracked source, git history, public assets, or built bundles (pattern scan only; no values printed). No `.env` in git history. | `git log --all -- .env` empty; grep over `src api public dist` empty. |

## Deployment constraint

The production deployment is **behind the repository**: `index.html` was last modified 2026-11-30 11:55 UTC while `vercel.json` was modified 15:45 UTC. Fixes made locally require an authorized deploy before they are visible at `theinkhome.live`. No deploy was performed for this audit.
