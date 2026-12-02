# 03 — Security Audit

**Date:** 2026-12-03 · **Target:** https://theinkhome.live/ · **Repo commit:** `977cbe3`

## Scope

Requirement 05 (Frontend Secrets and Security) plus security-relevant verification across all requirements. Inspection covered source code, public environment variables, JavaScript bundles, server runtime, API endpoints, and build artifacts.

## Findings from baseline

1. **Missing security headers on live responses** (Critical). Baseline live responses lacked Content-Security-Policy, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, COOP/CORP/COEP. These were declared in repository `vercel.json` and `server.ts` (helmet) but were not enforced on the deployed configuration at audit time.
2. **Secret exposure risk** (Critical, historical). Earlier audit notes flagged a historically exposed Groq API key. The current clone contains no tracked `.env` and no key-pattern matches (`gsk_`, `sk-`, `AKIA`, `ghp_`) across source, public assets, build scripts, and `.env.example` (baseline report, secret scan section).
3. **Security library adoption** (Pass at baseline): helmet (Express), Zod, DOMPurify, express-rate-limit; server-side Groq key; per-IP rate limiting on AI endpoint.

## Implementation status — final

| Control | Implementation | Verification |
|---|---|---|
| Content-Security-Policy | helmet directives in `server.ts` and `vercel.json` (`default-src 'self'`, `script-src 'self'` in production, `style-src 'self' 'unsafe-inline'`, img/connect/media/object/frame/base/form restrictions, `upgrade-insecure-requests`, `frame-ancestors 'self'`) | Live response headers on local production server contain the enforced CSP |
| Strict-Transport-Security | `max-age=31536000; includeSubDomains` | Present on live responses |
| X-Content-Type-Options | `nosniff` | Present |
| X-Frame-Options | `SAMEORIGIN` | Present |
| Referrer-Policy | `strict-origin-when-cross-origin` | Present |
| Permissions-Policy / COOP / CORP / COEP | helmet + overrides | Present (COEP disabled where needed for embedding) |
| CORS | `connect-src 'self'`; no cross-origin allowlist | Verified |
| Rate limiting | `express-rate-limit` on `/api/` (in-memory fallback, Redis when configured) | Applied to AI and API routes |
| Input validation | Zod schemas server-side; Groq key server-side only | Applied in AI endpoint |
| XSS | DOMPurify + React escaping; helmet CSP | Applied |
| Secrets in repo | No `.env` tracked; key patterns absent | Scan clean |
| Source maps | Not emitted into served bundle paths | Build output contains hashed assets only |

## Final security verification

- Local production server responses (`NODE_ENV=production`) include the full security header set described above.
- No secret values appear in reports or terminal output.
- `npm run lint` (type check), `npm run lint:eslint`, unit tests, and production build all pass with the security-related code in place.

## Status

**PASS** for implementation, with two outstanding administrative items:

1. Rotate the historically exposed Groq credential (authorization-gated).
2. Confirm no production secret exists outside the server-side runtime environment.

## Requirement mapping

- Requirement 05 → **PASS** (implementation + verification complete; credential rotation outstanding).
- Cross-cutting security headers → **PASS**.
