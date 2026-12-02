# 15 — Remaining Action Items

**Date:** 2026-12-03 · **Target:** https://theinkhome.live/ · **Repo commit:** `977cbe3`

## Open items — ordered

1. **Legal review (Critical/External).** Privacy Policy and Terms and Conditions require legal review (Bangladesh jurisdiction and applicable obligations) before launch. Engineering implementation complete; sign-off outstanding.

2. **Analytics enablement (High/External).** Vercel Analytics consent-gated code complete; account/project configuration and post-deploy event delivery verification outstanding.

3. **Credential rotation (High/Authorization-gated).** Historical Groq key exposure flagged in earlier audit notes; rotation recommended after explicit authorization. No key values are recorded here.

4. **Authorized production deploy (Critical path).** Commit `977cbe3` (clean head replacement + trailing-slash normalization) pushed to `main` (`977cbe3`); awaiting authorized `vercel --prod` deploy. Post-deploy live verification: `/`, `/api/health`, `/robots.txt`, `/sitemap.xml`, editorial routes, 404 behavior, security headers, consent-gated analytics, OG image.

5. **Final GO/NO-GO ratification (this report).** Decision recorded in `16_FINAL_LAUNCH_READINESS_REPORT.md`.

## Closed items

- Vercel deployment blocker (invalid `functions.api.page.ts.includeFiles` array → string): fixed; deployment `dpl_H7oFX8BJeWXicFcqFTyy63moqqJN` → **Ready**.
- Lighthouse CI SEO failure (noindex + conflicting canonicals): fixed; `npm run lhci:ci` → exit 0, all assertions pass.
- Production build, typecheck, lint, unit tests: all pass.

## Status

**Open:** items 1–5. **Engineering readiness:** GREEN.
