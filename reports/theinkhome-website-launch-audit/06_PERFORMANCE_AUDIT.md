# 06 — Performance Audit

**Date:** 2026-12-03 · **Target:** https://theinkhome.live/ · **Repo commit:** `977cbe3`

## Scope

Requirement 13 (Page Loading Speed) and image optimization (Requirement 12).

## Baseline (lab, live homepage)

| Metric | Baseline |
|---|---:|
| Performance score | 0.44 |
| LCP | 10.2 s |
| FCP | 1.3 s |
| CLS | 0.40 |
| TBT | 430 ms |
| TTFB | 70 ms |

Primary causes: oversized imagery (1.27 MB Medium cover for a 372×233 slot; ~1.0 MB 4000px logo rendered at 36×36), render-blocking resources, unused JS, unconditional Vercel Analytics.

## Final (lab, local production server)

| Metric | Final |
|---|---:|
| Performance score | **1.00** |
| LCP | **0.6 s** |
| FCP | **0.6 s** |
| CLS | **0.0** |
| TBT | **0 ms** |
| Speed Index | **0.6 s** |

Accessibility 0.95 · Best Practices 1.00 · SEO 1.00.

## Implementation evidence

- Prerendered static pages + serverless fallback (`api/page.ts`, `vercel.json` rewrites, `scripts/prerender.ts`).
- Consent-gated analytics reduced third-party work.
- Clean head replacement reduced document weight; final served documents ~2–3 KB HTML for editorial routes.

## Status

**PASS** — final lab run meets all asserted targets (LHCI: performance ≥ 0.4, final 1.00; LCP 0.6 s ≤ 2.5 s; CLS 0.0 ≤ 0.1; final TBT 0 ms).

Field (CrUX) data was not available in this environment; lab results are reported as lab-only.
