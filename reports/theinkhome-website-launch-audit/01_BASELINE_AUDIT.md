# 01 — Baseline Audit

**Date:** 2026-12-02 · **Target:** https://theinkhome.live/ · **Repo commit:** f37082f (`main`)
**Tools:** curl HTTP probes, repository inspection, Lighthouse 12 headless Chrome (mobile emulation, live URL), pattern-based secret scan. Raw Lighthouse JSON: `.cache/lighthouse-baseline-home.json` (gitignored).

## Lighthouse baseline (homepage, lab)

| Category | Score | Failing audits |
|---|---:|---|
| Performance | 44 | LCP 10.2 s, CLS 0.40, TBT 430 ms, render-blocking, oversized images, unused JS |
| Accessibility | 97 | `color-contrast`, `label-content-name-mismatch` |
| Best Practices | 73 | `errors-in-console`, `third-party-cookies`, `inspector-issues` |
| SEO | 92 | `robots-txt` |

FCP 1.3 s · TTFB 70 ms · total byte weight dominated by a 1.27 MB Medium cover and the 1.0 MB 4,000 px logo asset.

## Live route/status evidence

| Path | Status | Content-Type | Notes |
|---|---:|---|---|
| `/` | 200 | text/html | SPA shell, 3215 bytes |
| `/robots.txt` | 200 | text/html | **Returns SPA HTML**, not robots directives |
| `/sitemap.xml` | 200 | application/xml | Valid XML, 44 URLs; includes `/saved`, `/desk`; fabricated `lastmod` |
| `/privacy`, `/terms`, `/editorial` | 200 | text/html | SPA shell + client-rendered content |
| `/story/<slug>` | 200 | text/html | SPA shell; no server-rendered head for most stories |
| `/nonexistent-page-xyz` | **200** | text/html | **No real 404 status** |
| `/theme.js` | 200 | text/html | **Returns HTML → JS SyntaxError** |
| `/api/health` | 200 | application/json | Minimal public status |
| `/api/stories` | 200 | application/json | ~225 KB feed-derived archive |
| `/assets/og-image.jpg`, `/assets/favicon-32.png` | 200 | image/jpeg, image/png | Present |

HTTP `http://theinkhome.live/` → `308` → HTTPS (correct, no loop observed).

## Security header baseline (live production)

Present: `Strict-Transport-Security: max-age=63072000` (no `includeSubDomains`/`preload`).
Absent on live responses: Content-Security-Policy, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, COOP/CORP/COEP. These exist in repository `vercel.json` but were not in the deployed config at audit time.

## Secret exposure scan

- No `.env` file tracked now or in any commit (`git log --all -- .env` empty).
- Pattern scan for common key prefixes (`gsk_`, `sk-`, `AKIA`, `ghp_`) over `src/`, `api/`, `public/`, `dist/`, `server.ts`, `scripts/`, `.env.example`: **no matches**. No values were printed.
- `.gitignore` excludes `.env*` (except `.env.example`), `dist/`, `.cache/`.
- Caveat: the earlier `COMPREHENSIVE_AUDIT_AND_FIX_PLAN.md` claims a historically exposed Groq key. History visible in this clone contains no such file; **external credential rotation is still recommended but cannot be verified from this clone**. No key values appear in any report.

## Accessibility baseline details

- Contrast: decorative hero word spans at ~1.5:1 against dark background; some monogram avatars ~3.05:1 (normal text needs 4.5:1).
- Accessible-name mismatch: logo button labelled "The Ink Home — home" but visible text "The Ink Home / A PUBLICATION"; AI launcher labelled "Open Ink Assistant (Ctrl+K)" but visible "AI".
- Positive: skip link, semantic landmarks, keyboard focus handling in menus/dialog, reduced-motion support, ARIA labels on most controls.

## Performance baseline details

- LCP element: large hero/story imagery; 1.27 MB PNG cover served at `resize:fit:1024` for a 372×233 px slot; no WebP/AVIF negotiation for Medium CDN images.
- Logo `/assets/The_Ink_Home.webp` is 4,000×4,000, ~1.0 MB, rendered at 36×36.
- CLS 0.40 attributed to footer movement as content loads.
- Vercel Analytics script loads on every page without consent.

## Known limitations

- Only the live homepage was Lighthouse-audited; baseline scores for other routes are not asserted.
- Field (CrUX) data was not available in this environment; all numbers above are lab results.
- No deployment or DNS change was made.
