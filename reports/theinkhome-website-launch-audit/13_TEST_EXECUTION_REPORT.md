# 13 — Test Execution Report

**Date:** 2026-12-03 · **Target:** https://theinkhome.live/ · **Repo commit:** `977cbe3`

## Test suites executed (final state)

| Check | Command | Result |
|---|---|---|
| Type check | `npx tsc --noEmit` | **PASS** (exit 0) |
| Lint | `npm run lint:eslint` | **PASS** (0 errors, 0 warnings) |
| Unit tests | `npm run test -- --run` | **PASS** (4 files, 26 tests) |
| Production build | `npm run build` | **PASS** (vite build + prerender; 9 static pages, 35 story pages, 48 writer pages) |
| Lighthouse CI | `npm run lhci:ci` | **PASS** (exit 0; zero assertion failures) |

Unit test files executed: consent (5), format (7), api-server (10), seo (4) — all passing.

## End-to-end checks executed (local production server, `NODE_ENV=production`)

1. `GET /` → **200** text/html; single canonical `https://theinkhome.live/`; title `The Ink Home — Where Words Feel at Home`; no robots directive; no Vite scripts.
2. `GET /stories/` → **200** text/html; single canonical `https://theinkhome.live/stories`; no robots directive; title `Stories | The Ink Home`; `og:url` `https://theinkhome.live/stories`; no Vite scripts; ~2.3 KB document.
3. `GET /stories` → **301** → `/stories/` (trailing-slash normalization).
4. `GET /about`, `GET /writers`, `GET /about/`, `GET /` → status checks completed.
5. `GET /api/health` → **200** JSON.

## Lighthouse CI details

- Config: `lighthouserc.json` — audits of `http://localhost:3000/` and `http://localhost:3000/stories`.
- Assertions: performance ≥ 0.4, accessibility ≥ 0.9, SEO ≥ 0.9 (error level).
- Final run: both URLs green; `.lighthouseci/assertion-results.json` empty (all assertions passed); exit code 0.

## Build output

- `dist/index.html` ~3.7 kB; CSS 67.8 kB; JS chunks emitted per route code-splitting.
- Prerender: 9 static pages + 35 story pages + 48 writer pages.

## Status

**PASS** — all automated and local end-to-end checks green. No test was bypassed.
