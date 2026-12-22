# 08 - Testing Report

## Executed

| Check | Result | Notes |
|---|---|---|
| `npm run typecheck` | PASS | Exit 0 |
| `npm run lint` | PASS | Exit 0 after ignore cleanup + source lint fixes (warnings removed) |
| `npm run build:next` | PASS | Next.js production build completed; routes generated; `/ _not-found` present |
| `node --test --test-name-pattern="forged, expired and unsigned session tokens are rejected" tests/api.test.mjs` | PASS | 1/1 passed (isolated) |
| `npm run test` (full suite) | FAIL (incomplete confidence) | Full suite ran in background and exited 1; captured failing tail: `feedback is accepted once per order and visible in the shared snapshot` expected 200 got 404 (`tests/api.test.mjs` around line 830). Full pass/fail totals not captured in truncated tail. |

## Not run
- Playwright E2E (`npm run test:e2e`)
- Responsive/manual browser QA
- Accessibility audit
- Live Supabase/Razorpay verification

## Regression notes
- Auth invalid-token case passed when run in isolation; full-suite failure is currently in feedback flow (needs investigation).
- No test was disabled.
