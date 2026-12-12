# DineLoop — Environment Setup

**Last verified:** 2026-12-10 (local auth and Supabase auth mock contracts)
**Repository:** `C:\Users\MOTILAL PRASAD\Downloads\Dineloop` (package name `tableflow`)
**App type:** Next.js 15.5 App Router, React 19.1, TypeScript 5.9, Tailwind 3.4.

This document describes how the project was actually run and verified in this environment. Nothing here implies a live Supabase project, live Razorpay account or physical device was available.

---

## 1. Verified local toolchain

| Item | Value |
|---|---|
| OS | Windows (win32) |
| Shell | PowerShell 7 (`pwsh`) |
| Node.js | `v26.5.0` |
| Package manager | `npm` |
| Browser for E2E | Google Chrome, driven by Playwright (`channel: 'chrome'`, headless) |
| Local persistence | `data/demo-store.json` via `LocalDemoAdapter` |
| Local staff identity | `data/staff-accounts.json` |
| Local sessions | `data/auth-sessions.json` |

The repository has no configured Supabase project or credentials. In development, the default is the local JSON adapter and local signed payment simulator. Automated tests use `LocalDemoAdapter`, except the mocked PostgREST contract tests noted in the verification report.

---

## 2. Install and run

```powershell
npm install
npm run dev            # http://localhost:3000
```

Production-style local run:

```powershell
npm run build
npm run start
```

Useful demo sign-ins (created on first start unless overridden by `TF_SEED_*_PASSWORD`):

| Staff | Username | Password |
|---|---|---|
| Owner | `owner` | `demo-owner-pass` |
| Manager | `manager` | `demo-manager-pass` |
| Kitchen | `kitchen` | `demo-kitchen-pass` |

These are local demo credentials only. Supabase mode uses staff email/password identities provisioned and linked by an authorized owner; the application does not create or invite Auth users.

---

## 3. Environment variables

Copy `.env.example` to `.env` only when you need a non-default configuration. **Never commit `.env` and never paste secrets into a chat or issue.**

### 3.1 Persistence

| Variable | Purpose | Default when unset |
|---|---|---|
| `DATA_ADAPTER` | `local` or `supabase` | `local` in development; `supabase` in production |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL used by the server adapter | Required for `supabase` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only access to `app_states` | Required for `supabase`; never expose to browser code |
| `SUPABASE_AUTH_ANON_KEY` | Project anon key used by the server-side Supabase Auth sign-in client | Required for staff sign-in with `supabase`; do not expose through browser code |
| `SUPABASE_RESTAURANT_ID` | Tenant row selected by the adapter | `rest_olive_kitchen` |

Set `DATA_ADAPTER=supabase` explicitly for production. The application refuses to use the anon key for server persistence and does not fall back to local storage if Supabase configuration or the connection is invalid. The runtime stores one JSONB snapshot per restaurant in `app_states`; normalized tables in the migrations remain a target schema, not the current read/write path. A restaurant ID other than the demo default must already have a provisioned `app_states` row and matching staff accounts.

### 3.2 Authentication

With `DATA_ADAPTER=supabase`, staff sign-in uses Supabase Auth email/password. A staff row must be linked to the Auth user with `staff.auth_user_id`, be active, and belong to `SUPABASE_RESTAURANT_ID`. The app derives role and restaurant scope from that server-side row. Authorized owners must provision/link identities separately; the app never creates or invites staff. Migration `0008_staff_auth_sessions.sql` adds the identity link, private session registry and shared atomic login limiter. Apply it only after checking the authorised project's migration history.

With the local adapter, the seeded username/password accounts and JSON session store remain available for development and tests. The production `/api/auth/demo-login` route is disabled regardless of `TF_DEMO_AUTH`.

| Variable | Purpose | Behaviour when unset |
|---|---|---|
| `SESSION_SECRET` | Shared signing secret for the HttpOnly staff session cookie (at least 32 random characters; identical across instances) | Session creation fails with `503 AUTH_CONFIG` in production; development has a local fallback |
| `TF_SEED_OWNER_PASSWORD` | Seed owner password | `demo-owner-pass` |
| `TF_SEED_MANAGER_PASSWORD` | Seed manager password | `demo-manager-pass` |
| `TF_SEED_KITCHEN_PASSWORD` | Seed kitchen password | `demo-kitchen-pass` |
| `TF_DEMO_AUTH` | `off` disables local development `/api/auth/demo-login` | Enabled only for local development; never allowed in production or Supabase mode |

Supabase login attempts are counted by an atomic database function, keyed by an HMAC of IP and normalized email, with a maximum of 10 attempts per rolling 10-minute window. The session cookie is `HttpOnly`, `SameSite=Lax`, and `Secure` in production. Middleware gates `/admin`, `/kitchen` and `/setup`; APIs still validate the active server-side session and role for every protected operation.

### 3.3 Payments (sandbox only)

| Variable | Purpose | Behaviour when unset |
|---|---|---|
| `PAYMENT_SIMULATOR_SECRET` | HMAC secret for the local signed event simulator | Local simulator default is used by the demo |
| `RAZORPAY_KEY_ID` | **Test** key (`rzp_test_…`) | Sandbox checkout falls back to the local simulator |
| `RAZORPAY_KEY_SECRET` | Razorpay test secret | Same |
| `RAZORPAY_WEBHOOK_SECRET` | Verifies `X-Razorpay-Signature` over the raw body | Razorpay configuration is refused; webhook verification fails closed |
| `PAYMENTS_ALLOW_LIVE` | Must be exactly `true` to allow `rzp_live_` keys | Live keys are refused |

The code refuses `rzp_live_` keys unless `PAYMENTS_ALLOW_LIVE=true` **and** a webhook secret is configured. This build was never given real test credentials, so no live gateway call was made.

### 3.4 Public URLs / QR

| Variable | Purpose | Behaviour when unset |
|---|---|---|
| `PUBLIC_APP_URL` | Base URL embedded in customer QR links | Falls back to the request origin |
| `NEXT_PUBLIC_APP_URL` | Alternative public base URL | Same |
| `NEXT_PUBLIC_MENU_BASE_URL` | Alternative menu base URL | Same |
| `NEXT_PUBLIC_DEMO_MODE` | Shows/hides demo labels | Demo labels shown |

When the resolved base URL is `localhost`/`127.0.0.1`, the admin QR toolkit shows a warning and reports `localhost: true`. A physical phone cannot scan a localhost link; set a reachable URL (for example an HTTPS tunnel) before a device pilot.

---

## 4. Database migrations

Migrations live in `supabase/migrations/`:

| File | Contents | Applied? |
|---|---|---|
| `0001_initial.sql` | Core restaurant/table/menu/order schema | **Unverified** |
| `0002_lock_down_app_states.sql` | Locks down snapshot access | **Unverified** |
| `0003_served_response.sql` | Served/received lifecycle columns | **Unverified** |
| `0004_integrated_lifecycle.sql` | Fulfilment, guest tokens, cash, intents, loyalty, notifications | **Unverified** |
| `0005_mvp_fulfilment_and_loyalty_orders.sql` | MVP fulfilment/loyalty order extensions | **Unverified** |
| `0006_recommendations_and_refunds.sql` | Pairings, recommendation telemetry, refund ledger (Phase 5/7) | **Unverified** |
| `0007_table_qr_tokens.sql` | Per-table QR access tokens | **Unverified** |
| `0008_staff_auth_sessions.sql` | Supabase Auth staff links, server-only sessions, and shared login rate limiting | **Unverified; not applied here** |

Migration status could not be queried: `supabase/config.toml` and authorised staging credentials were not supplied. Applying pending migrations and verifying live RLS or Auth behavior are **BLOCKED** until the project owner provides access.

---

## 5. Test commands and their servers

| Command | What it does | Port / state |
|---|---|---|
| `npm run typecheck` | `tsc --noEmit` | none |
| `npm run lint` | `eslint .` | none |
| `npm test` | `node --test tests/*.test.mjs` | Spawns `npm run dev` on **3100** and mutates `data/demo-store.json` |
| `npm run test:e2e` | `playwright test` | Spawns `npm run dev` on **3105** and mutates `data/demo-store.json` |

**Do not run `npm test` and `npm run test:e2e` at the same time.** Both mutate the same JSON store and both start servers. Run them sequentially.

The E2E suite is not hermetic: it changes the business type, fulfilment modes, orders and feedback. A `RESET` mutation runs in `afterAll`, but a failed run can leave state behind.

---

## 6. Production build expectations

`npm run build` was last observed to compile **37 routes** with no errors. Build output is intentionally not committed (`.next/`).

---

## 7. What is blocked in this environment

| Capability | Blocker |
|---|---|
| Supabase migrations / adapter round-trip / RLS proof | No project URL, keys or `supabase/config.toml` |
| Real Razorpay test-mode checkout | No `rzp_test_` credentials or webhook secret |
| Physical QR scan and printer/PDF sign-off | No reachable public URL and no device/printer |
| Load, penetration and multi-instance tests | Out of scope for the local demo |

See `DINELOOP_KNOWN_LIMITATIONS.md` for the full list and `DINELOOP_FINAL_TEST_REPORT.md` for the evidence.
