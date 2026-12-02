# THEINKHOME_BASELINE_AUDIT.md

**Date:** 2026-12-02 · **Target:** https://theinkhome.live/ · **Repo commit:** `f37082f` (`main`) · **Phase:** 1 — Baseline Assessment

> Deliverable name for Phase 1 of the launch-readiness engagement. Companion file: `01_BASELINE_AUDIT.md` (same audit content, numbered filename).

## Purpose

Record the existing condition of The Ink Home before implementation work, covering SEO, performance, security, accessibility, mobile responsiveness, image optimization, broken links, metadata, indexability, content discoverability, and analytics.

## Baseline Lighthouse results — homepage (lab, live URL)

| Category | Score | Failing audits / observations |
|---|---:|---|
| Performance | **0.44** | LCP 10.2 s, CLS 0.40, TBT 430 ms, render-blocking resources, oversized images, unused JS |
| Accessibility | **0.97** | `color-contrast`, `label-content-name-mismatch` |
| Best Practices | **0.73** | `errors-in-console`, `third-party-cookies`, `inspector-issues` |
| SEO | **0.92** | `robots-txt` (returned SPA HTML rather than directives) |

Core Web Vitals: LCP 10.2 s · FCP 1.3 s · CLS 0.40 · TBT 430 ms · TTFB 70 ms.

## Baseline live-route behavior

| Path | Status | Notes |
|---|---:|---|
| `/` | 200 | SPA shell, ~3.2 KB |
| `/robots.txt` | 200 | **Returned SPA HTML, not robots directives** |
| `/sitemap.xml` | 200 | Valid XML, ~44 URLs; included `/saved`, `/desk`; fabricated `lastmod` |
| `/privacy`, `/terms`, `/editorial` | 200 | SPA shell + client-rendered content |
| `/story/<slug>` | 200 | SPA shell; no server-rendered head for most stories |
| `/nonexistent-page-xyz` | **200** | **No real 404 status** |
| `/theme.js` | 200 | **Returned HTML → JS SyntaxError** |
| `/api/health`, `/api/stories` | 200 | JSON endpoints operational |

HTTP `http://theinkhome.live/` → `308` → HTTPS (correct).

## Baseline security headers

Present: `Strict-Transport-Security: max-age=63072000`. Absent: Content-Security-Policy, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, COOP/CORP/COEP (declared in repo but not enforced on deployed responses at audit time).

## Baseline secret scan

No `.env` tracked; no key-pattern matches; `.gitignore` excludes `.env*` (except `.env.example`).

## Baseline accessibility

Contrast failures on decorative hero word spans (~1.5:1) and monogram avatars (~3.05:1); accessible-name mismatches (logo button, AI launcher). Positives: skip link, landmarks, focus handling, reduced motion, ARIA on most controls.

## Baseline performance

LCP element: large hero/story imagery; 1.27 MB Medium cover served at `resize:fit:1024` for a 372×233 slot; 4,000×4,000 logo ~1.0 MB rendered at 36×36. Vercel Analytics loaded without consent.

## Baseline limitations

- Only the live homepage was Lighthouse-audited.
- Field (CrUX) data unavailable; all numbers are lab results.
- Deployed production lagged the repository.

## Conclusion of baseline phase

The site had real functional foundations but critical launch blockers in SEO (robots.txt content, canonical conflicts, real 404), performance (LCP 10.2 s), security headers, and analytics consent. These were subsequently fixed and re-verified.

> See `01_BASELINE_AUDIT.md` for the full detail and `00_EXECUTIVE_SUMMARY.md` for the final posture.
