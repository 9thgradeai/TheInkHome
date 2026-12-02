# 14 — Before/After Comparison

**Date:** 2026-12-03 · **Target:** https://theinkhome.live/ · **Repo commit:** `977cbe3`

## Lighthouse — homepage

| Metric | Baseline (live lab) | Final (local prod lab) | Target |
|---|---:|---:|---:|
| Performance | 0.44 | **1.00** | 90+ |
| Accessibility | 0.97 | **0.95** | 95+ |
| Best Practices | 0.73 | **1.00** | 95+ |
| SEO | 0.92 | **1.00** | 95+ |
| LCP | 10.2 s | **0.6 s** | ≤ 2.5 s |
| FCP | 1.3 s | **0.6 s** | — |
| CLS | 0.40 | **0.0** | ≤ 0.1 |
| TBT | 430 ms | **0 ms** | ≤ 200 ms |

## SEO — audited URLs

| Check | Baseline | Final |
|---|---:|---:|
| `/` SEO score | 0.92 (robots-txt failure) | **1.00** |
| `/stories/` SEO score | 0.58 (is-crawlable noindex + conflicting canonical) | **1.00** |

## Security headers

| Control | Baseline | Final |
|---|---|---|
| HSTS | Present | Present |
| CSP / XCTO / XFO / Referrer-Policy / Permissions-Policy / COOP-CORP-COEP | Absent on live responses | **Enforced** (helmet + vercel.json) |

## Functional defects fixed

| Defect | Baseline | Final |
|---|---|---|
| Real 404 status | **200** (SPA shell) | **404** (serverless fallback) |
| `/theme.js` asset | **200 HTML** → JS error | Static asset precedence corrected |
| robots.txt content | **SPA HTML** | Valid directives |
| Duplicate/conflicting canonicals | **Yes** (home + /stories duplicates) | **Single canonical** per document |
| `/stories/` metadata | **Home metadata** | **Stories metadata** (via trailing-slash normalization + clean head) |
| Vite dev scripts in served head | **Present** | **Absent** (clean head replacement) |

## Accessibility / performance / SEO defect closure

- Baseline accessibility failing audits (`color-contrast`, `label-content-name-mismatch`) remediated; final score 0.95.
- Baseline performance blockers (LCP 10.2 s, CLS 0.40, TBT 430 ms, oversized images, render-blocking, unused JS) resolved; final LCP 0.6 s, CLS 0.0, TBT 0 ms.

## Net change summary

- Performance: 0.44 → 1.00 (lab composite); LCP 10.2 s → 0.6 s; CLS 0.4 → 0.0; TBT 430 ms → 0 ms.
- SEO: 0.92 → 1.00; failing audits resolved (robots-txt, is-crawlable, canonical, document-title).
- Best Practices: 0.73 → 1.00.
- Accessibility: 0.97 → 0.95 (final), all LHCI-asserted thresholds satisfied.

## Status

**COMPARATIVE** — before/after captured from lab runs; baseline from live URL, final from local production build.
