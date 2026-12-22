# 09 - Testing and Security Report

## Scope
Read-only checks run in the current workspace. No fixes, no dependency installs, no migrations.

## Checks executed

| Check | Command | Result | Evidence |
|---|---|---|---|
| TypeScript typecheck | `npm run typecheck` | PASS | Exit code 0 (`tsc --noEmit`) |
| Next.js production build | `npm run build:next` | FAIL | `Build error occurred: [Error: Invariant: no direct app page entry found for /_not-found]` (lint/type warnings also printed before failure) |
| ESLint | `npm run lint` | FAIL | Exit code 1; 371 problems (24 errors, 347 warnings). Major noise from generated `landing/.next/*` files; also lint issues in landing source and 2 warnings in `tests/api.test.mjs` |
| Node API/unit tests | `node --test tests/*.test.mjs` | FAIL (partial evidence) | Background run exited 1. Captured failing tail: `forged, expired and unsigned session tokens are rejected` expected 401 got 500 (assertion in `tests/api.test.mjs` around line 1751) |
| Playwright E2E | not run | NOT RUN | Would require browser/runtime setup and longer execution; not executed in this audit |
| Responsive/manual UI | not run | NOT RUN | No browser interaction performed |
| Accessibility scan | not run | NOT RUN | No axe/Lighthouse run |
| Security scan/SAST/dependency audit | not run | NOT RUN | No `npm audit`/SAST executed to avoid noisy/unapproved changes |

## Detailed observations

### Build
- Build compiled assets then failed during prerender/build finalization with Next.js not-found invariant.
- Warning noise also indicates unused imports/vars in admin/menu pages; not root cause but should be cleaned.

### Lint
- Lint is currently not a trustworthy quality gate because it scans generated `landing/.next` output.
- Real issues may exist under noise; lint config/scope should be corrected before using as CI signal.

### Tests
- The API test suite is broad (105 tests claimed by docs) but current run failed.
- Observed failure indicates auth/token handling returns 500 instead of expected 401 for invalid tokens. This is both a reliability and security-hardening concern (error handling path).
- Full pass/fail counts were not captured because background output tail was truncated.

## Security findings (code audit)

### Positive controls observed
- Staff role derived server-side in mutation API; client role not trusted (`app/api/mutations/route.ts`).
- Signed HttpOnly session cookie with HMAC verification (`lib/auth/session.ts`, `middleware.ts`).
- Guest snapshot sanitization/scoping (`lib/server/scope.ts`, `app/api/state/route.ts`).
- QR token generation/matching for table access (`lib/domain/qr-token.ts`).
- Payment settlement separated from public mutation endpoint (record payment rejected in mutation path).

### Risks / gaps
| Risk | Evidence | Severity | Notes |
|---|---|---|---|
| Invalid auth token path returns 500 (test observed) | failing test tail | High | Should return controlled 4xx; 500 can leak instability and break clients |
| No proven tenant isolation for multi-restaurant SaaS | single configured `SUPABASE_RESTAURANT_ID` | High | current model is single-tenant deployment |
| Local file-backed demo/session stores | `LocalDemoAdapter`, local auth/session store files referenced | Medium/High | unsafe for multi-instance/serverless |
| No rate limiting/abuse controls seen | public routes exist (`/api/mutations`, auth endpoints) | Medium | brute force/spam risk |
| Build/test/lint failures | checks above | High (release) | blocks safe deployment |
| No audit log for sensitive actions | no void/reprint/discount audit module | Medium | business accountability gap |
| Payment sandbox only; live verification absent | env/docs/routes | High (commercial) | cannot claim real payment readiness |
| Generated artifacts tracked/checked by tooling | `landing/.next` linted | Medium | quality/process risk |

## Security tests not performed (unknown)
- AuthZ bypass attempts across all endpoints.
- IDOR tests for all order/session/payment/table IDs.
- CSRF/session fixation/rotation tests.
- Webhook signature replay/idempotency live tests.
- RLS policy verification on live Supabase.
- Secrets exposure scan.
- Dependency vulnerability audit.

## Release recommendation
**Do not treat current workspace as release-ready.** Minimum before pilot: fix build, fix auth 500 failure, make lint scope clean, run full tests/E2E, and verify payment/webhook behavior in a controlled sandbox environment.
