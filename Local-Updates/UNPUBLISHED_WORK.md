# Unpublished (uncommitted) work

This records work that was **uncommitted when the cleanup began** on 2026-12-22. It was deliberately kept out of the credential-only commits (`834fb43`, `2fe397c`) so those commits contain only the demo-admin credential. These files are now included in the cleanup commit on this branch.

Verification at 2026-12-22: `npm run typecheck` and `npm run lint` pass after the reorganization. `npm run build:next` passed before the reorganization. The full `npm test` run still has one known failure: `feedback is accepted once per order and visible in the shared snapshot` returns `404` instead of `200` (`tests/api.test.mjs`, around line 830).

## Modified source files

| File | Change | Why |
|---|---|---|
| `app/admin/orders/page.tsx` | Removed unused `Tabs`, `TabsList`, `TabsTrigger` import. | Lint cleanup. |
| `app/admin/page.tsx` | Removed unused `Clock3` icon, `activeOrders` computation and `orderBadgeCode` helper. | Lint cleanup. |
| `app/menu/[restaurantSlug]/page.tsx` | Removed unused `formatINR` import and unused `removeLine` from `useCart()`. | Lint cleanup. |
| `tests/api.test.mjs` | Removed two unused assigned variables in test bodies. | Lint cleanup. |
| `eslint.config.mjs` | Replaced broad ignore block with an explicit list and added `landing/**`, `restroflow/**`, `DineLoop-Audit/**`, `DineLoop-Implementation-Report/**`. | Keeps separate/reference workspaces out of `eslint .` while linting app source. |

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
