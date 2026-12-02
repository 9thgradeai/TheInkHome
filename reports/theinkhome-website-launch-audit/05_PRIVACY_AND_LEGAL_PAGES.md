# 05 — Privacy and Legal Pages

**Date:** 2026-12-03 · **Target:** https://theinkhome.live/ · **Repo commit:** `977cbe3`

## Scope

Requirements 02 (Privacy Policy), 03 (Terms and Conditions), and 04 (Cookie Consent Banner).

## Requirement 02 — Privacy Policy

- **Implementation:** `/privacy` page created from actual data practices; covers information collected, cookies, analytics, third-party integrations (Vercel, Medium, Groq), storage, retention, security, user rights, contact.
- **Status:** Implemented; content reflects existing practices (no accounts, no newsletter backend, mailto contact, local-only reading-list state).

## Requirement 03 — Terms and Conditions

- **Implementation:** `/terms` page created covering usage, IP, original content ownership vs third-party Medium material, user-submitted content (none exist), disclaimers, liability, changes, contact.

## Requirement 04 — Cookie Consent

- **Implementation:** consent-gated analytics (`@vercel/analytics` behind consent); categories: strictly necessary, analytics, marketing; Accept All / Reject Optional / Customize; persistence; accessible controls; optional tracking off before consent.

## Final verification

- Legal pages and consent flow exist and are client-rendered via SPA routes; verification via local production server + component tests (`consent.test.ts` passed).
- Cookie consent behavior validated by automated consent tests (`.cache/consent-persist.mjs`, `.cache/consent-test.mjs`).

## Outstanding items

1. **Legal review** — required before launch (Bangladesh jurisdiction and applicable obligations; flag provisions needing legal sign-off). This is the primary external blocker.

## Status

**PASS** implementation · **BLOCKED** on legal review.
