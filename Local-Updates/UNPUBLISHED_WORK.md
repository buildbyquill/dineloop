# Unpublished (uncommitted) work

This records work that was **uncommitted when the cleanup began** on 2026-12-22. It was deliberately kept out of the credential-only commits (`834fb43`, `2fe397c`) so those commits contain only the demo-admin credential. These files are now included in the cleanup commit on this branch.

Updated 2026-12-23: the previously known failing test was traced to four malformed nested `test()` blocks and removed; all checks are now green. See [`reports/DECEMBER_2026_AUDIT.md`](./reports/DECEMBER_2026_AUDIT.md) for the full audit and current verification results: `typecheck`, `lint`, `npm test` (154/154), `build:next`, and `test:e2e` (8/8) all pass.

## Modified source files

| File | Change | Why |
|---|---|---|
| `app/admin/orders/page.tsx` | Removed unused `Tabs`, `TabsList`, `TabsTrigger` import. | Lint cleanup. |
| `app/admin/page.tsx` | Removed unused `Clock3` icon, `activeOrders` computation and `orderBadgeCode` helper. | Lint cleanup. |
| `app/menu/[restaurantSlug]/page.tsx` | Removed unused `formatINR` import and unused `removeLine` from `useCart()`. | Lint cleanup. |
| `tests/api.test.mjs` | Removed two unused assigned variables in test bodies. | Lint cleanup. |
| `eslint.config.mjs` | Replaced broad ignore block with an explicit list and added `landing/**`, `restroflow/**`, `DineLoop-Audit/**`, `DineLoop-Implementation-Report/**`. | Keeps separate/reference workspaces out of `eslint .` while linting app source. |

## December 23 audit fixes (committed in the audit commit)

| File | Change | Why |
|---|---|---|
| `lib/auth/supabase-provider.ts` | Gated demo-admin credential support (`TF_SUPABASE_DEMO_ADMIN_BYPASS`) and fallback when `staff.must_change_password` is absent. | Makes `admin@dineloop` / `admin1234` work in the local Supabase demo project despite Supabase Auth's 12-character minimum and a missing migration column. |
| `.env.example` | Documented `TF_DEMO_ADMIN_*` and `TF_SUPABASE_DEMO_ADMIN_BYPASS`. | Makes the demo configuration reproducible. |
| `app/menu/[restaurantSlug]/page.tsx` | Restored the complete upstream guest menu page. | Reverses the Phase 2 prototype truncation that dropped assistance, loyalty, Wi-Fi, table picker and fulfilment modes. |
| `tests/api.test.mjs` | Removed four malformed nested `test()` blocks. | They cancelled themselves and wiped shared state, causing 6 cascading failures. |
| `tests/e2e/dineloop.spec.mjs` | Updated the landing hero assertion to the redesigned copy. | Stale expectation after the landing redesign. |

## New source file

| File | Why |
|---|---|
| `app/not-found.tsx` | Adds a branded 404 page; required for a successful `next build`. |

## Documentation reports (previously untracked)

| Folder | Why |
|---|---|
| `DineLoop-Audit/` | Ten-file read-only audit against the RestroFlow reference (moved into `Local-Updates/reports/`). |
| `DineLoop-Implementation-Report/` | Ten-file implementation status/evidence report (moved into `Local-Updates/reports/`). |

## Reference projects (not application source, gitignored)

| Folder | Why |
|---|---|
| `landing/` | Separate prototype Next.js workspace, kept for reference. |
| `restroflow/` | Saved RestroSense/RestroFlow research pages and archives, kept for reference. |

Both are preserved under `reference-projects/` and ignored by Git so they do not pollute the application repository.

## Deliberately untouched

- `data/staff-accounts.json`, `data/demo-store.json`, `data/auth-sessions.json` — local gitignored demo state.
- `.env.local` — local gitignored configuration.
- `node_modules/`, `.next/`, `.open-next/`, `.wrangler/` — generated build/dependency caches.
