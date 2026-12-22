# DineLoop — Environment Setup

**Last verified:** 2026-12-13 (Cloudflare Workers deployment preparation)
**Repository:** `C:\Users\MOTILAL PRASAD\Downloads\Dineloop` (package name `tableflow`)
**App type:** Next.js 15.5 App Router, React 19.1, TypeScript 5.9, Tailwind 3.4.
**Deployment target:** Cloudflare Workers via `@opennextjs/cloudflare` (Node.js compatibility runtime). This is configured but **not deployed** from this environment.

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
| Cloudflare adapter | `@opennextjs/cloudflare` 1.21.0 |
| Cloudflare CLI | `wrangler` 4.173.1 |
| Cloudflare runtime | Workers with `nodejs_compat`, compatibility date `2026-12-01` |

The repository has no configured Supabase project or credentials. In development, the default is the local JSON adapter and local signed payment simulator. Automated tests use `LocalDemoAdapter`, except the mocked PostgREST contract tests noted in the verification report.

---

## 2. Install and run

```powershell
npm install
npm run dev            # http://localhost:3000
```

Production-style local run:

```powershell
npm run build        # OpenNext build (also produces .next via build:next)
npm run start
```

For a plain Next.js build without the Cloudflare bundle, use `npm run build:next`.

Useful demo sign-ins (created on first start unless overridden by `TF_SEED_*_PASSWORD`):

| Staff | Username | Password |
|---|---|---|
| Owner | `owner` | `demo-owner-pass` |
| Manager | `manager` | `demo-manager-pass` |
| Kitchen | `kitchen` | `demo-kitchen-pass` |

These are local demo credentials only. Supabase mode uses staff email/password identities provisioned and linked by an authorized owner; the application does not create or invite Auth users.

---

## 3. Cloudflare deployment

### 3.1 Selected architecture and why

DineLoop deploys as a **single Cloudflare Worker** built by **`@opennextjs/cloudflare` 1.21.0** with Wrangler 4.173.1:

```text
Browser / QR scan
      │ HTTPS
      ▼
Cloudflare Worker (dineloop)                 static assets binding (ASSETS)
  ├── Next.js App Router SSR pages            .open-next/assets
  ├── /api/* route handlers (Node runtime)
  ├── middleware.ts (signed cookie gate)
  └── @supabase/supabase-js (server only)
            │ HTTPS
            ▼
      Supabase PostgREST + Supabase Auth
```

`@opennextjs/cloudflare` is the correct adapter for this codebase. It runs the full Next.js 15.5 server output on the Workers Node.js compatibility runtime, so existing `node:crypto` HMAC/session code, `Buffer` in QR/PDF/invoice routes, and Node-style route handlers keep working. The alternative, `@cloudflare/next-on-pages`, requires `export const runtime = "edge"` on every dynamic route and does not support the Node APIs this app already uses; adopting it would have meant rewriting working authentication, QR and invoice code.

The application is fully dynamic (every data route is `force-dynamic`, and the browser polls `/api/state`). It does not use ISR, `revalidatePath`/`revalidateTag` or the Next data cache, so **no R2 bucket, Durable Object queue or D1 tag cache is configured**. If caching is added later, add the matching bindings to `wrangler.jsonc` and overrides to `open-next.config.ts`.

Key files:

| File | Purpose |
|---|---|
| `wrangler.jsonc` | Worker name, `nodejs_compat`, static assets, non-secret runtime defaults |
| `open-next.config.ts` | `defineCloudflareConfig({})`; no cache overrides because none are used |
| `public/_headers` | Immutable caching for `/_next/static/*` |
| `.dev.vars.example` | Local preview template (`NEXTJS_ENV=development`) |
| `package.json` | `build`/`build:next`, `cf:build`, `preview`, `deploy`, `upload`, `cf-typegen` scripts |

### 3.2 Local development versus the Worker runtime

- `npm run dev` continues to use `LocalDemoAdapter`, JSON accounts and JSON sessions. Nothing about the local workflow changed.
- `LocalDemoAdapter`, `lib/auth/accounts.ts` and `lib/auth/session-store.ts` are Node/file-backed. They are now **lazily imported** only when `DATA_ADAPTER=local`, so the production Worker bundle never initialises `node:fs`.
- Production (`NODE_ENV=production`, inlined by the adapter) defaults to the Supabase adapter and **fails closed** if Supabase configuration is missing. `wrangler.jsonc` also sets `DATA_ADAPTER=supabase` and `TF_DEMO_AUTH=off` explicitly.
- `wrangler dev` / `opennextjs-cloudflare preview` run Workerd, which has no writable `data/` directory. Do **not** expect `LocalDemoAdapter` to work in preview. Data-backed preview checks need a Supabase-compatible endpoint. In this environment they were exercised against a **local mock PostgREST/Auth harness** (see 3.5); they have not been exercised against a real Supabase project.

### 3.3 Build, preview and deploy commands

```powershell
npm run cf:build     # next build + OpenNext Cloudflare bundle (.open-next/)
npm run preview      # build, then serve locally with wrangler dev (Workerd)
npm run deploy       # build, then deploy to the configured Cloudflare account
npm run upload       # build, then upload a version without promoting it
npm run cf-typegen   # regenerate cloudflare-env.d.ts from bindings
```

`npm run cf:build` is an explicit OpenNext build. `npm run build` also runs the OpenNext build, because Cloudflare Workers Builds auto-detects `npm run build`; this keeps the dashboard default working. It still produces the normal `.next` output (via `build:next`) for Node hosting and local E2E. `open-next.config.ts` sets `buildCommand: 'npm run build:next'` so OpenNext does not call `npm run build` recursively. `npm run start` (Node) is unchanged.

Deployment requires an authenticated Wrangler session (`wrangler login`) and an account with Workers access. **No deployment, DNS change or production infrastructure change was performed in this environment.**

When configuring Workers Builds, the auto-detected commands are safe to keep:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

Using `npm run cf:build` as the build command is also equivalent. Do not set the deploy command to `npm run deploy` while a build command is also configured, or the project will build twice.

### 3.4 Environment variables and secrets on Cloudflare

Cloudflare distinguishes three places:

1. **`wrangler.jsonc` `vars`** — non-secret runtime defaults committed here: `DATA_ADAPTER=supabase`, `TF_DEMO_AUTH=off`.
2. **Worker secrets/runtime variables** — set with `wrangler secret put <NAME>` or the dashboard. These are available through `process.env` at runtime.
3. **Build-time variables** — required in Workers Builds configuration for `NEXT_PUBLIC_*` values, because Next.js inlines them into the browser bundle during `next build`.

Required runtime secrets:

| Secret | Required | Notes |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only. Never prefix with `NEXT_PUBLIC_`, never put in `wrangler.jsonc`, never expose to the browser. |
| `SUPABASE_AUTH_ANON_KEY` | Yes | Read only by server-side Supabase Auth sign-in code. Intentionally not `NEXT_PUBLIC_`. |
| `SESSION_SECRET` | Yes | At least 32 random characters; must be identical across Worker versions. Session creation fails closed without it. |
| `PAYMENT_SIMULATOR_SECRET` | If simulator used | Sandbox-only HMAC secret. |
| `RAZORPAY_KEY_SECRET` | Only for test-mode Razorpay | Must be a `rzp_test_` secret; live keys are refused. |
| `RAZORPAY_WEBHOOK_SECRET` | Only for Razorpay webhooks | Verifies the raw request body signature. |

Required runtime variables:

| Variable | Value |
|---|---|
| `DATA_ADAPTER` | `supabase` (already set in `wrangler.jsonc`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `SUPABASE_RESTAURANT_ID` | Tenant/restaurant row, default `rest_olive_kitchen` |
| `PUBLIC_APP_URL` | Deployed HTTPS origin used in QR codes, e.g. `https://order.example.com` |
| `NEXT_PUBLIC_DEMO_MODE` | `false` for a real deployment (build-time inlined) |
| `TF_DEMO_AUTH` | `off` (already set in `wrangler.jsonc`) |

`RAZORPAY_KEY_ID` is a public test key and may be a normal runtime variable only if sandbox checkout is enabled.

Server-only credential rules:

- `SUPABASE_SERVICE_ROLE_KEY` is read only in `lib/data/configuration.ts` / `SupabaseAdapter` and `lib/auth/supabase-provider.ts`, both server modules. It is never referenced in a client component and must never be placed under a `NEXT_PUBLIC_` name.
- `SUPABASE_AUTH_ANON_KEY` is deliberately **not** named `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the browser never talks to Supabase in this architecture.
- `SESSION_SECRET` signs the HttpOnly staff cookie and is used for Supabase login-rate-limit key hashing.
- `wrangler.jsonc` is validated by `tests/cloudflare-contracts.test.mjs` to contain none of these secrets.

Example secret upload (run only with authorised credentials, never paste values into chat or logs):

```powershell
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put SUPABASE_AUTH_ANON_KEY
npx wrangler secret put SESSION_SECRET
npx wrangler secret put PUBLIC_APP_URL   # non-secret but convenient as a Worker var
```

`keep_vars: true` in `wrangler.jsonc` prevents a deployment from deleting dashboard-managed variables. Secrets and runtime variables should still be verified after every deploy.

### 3.5 Workerd verification performed (local mock Supabase)

The Worker bundle was built and served locally with `opennextjs-cloudflare preview` (Wrangler/Workerd) against a temporary Supabase-compatible mock, not a real project. The mock implemented the PostgREST `app_states` compare-and-swap, `staff`/`staff_auth_sessions` tables, `consume_staff_login_attempt` RPC and Supabase Auth password grant used by `SupabaseAdapter` and `supabase-provider.ts`. Two Workers were started against the same mock with `SUPABASE_RESTAURANT_ID=rest_olive_kitchen` and `restaurant-b` to exercise tenant isolation.

Results (25 checks on tenant A, 7 on tenant B, all passing):

- Middleware redirect `/admin` → `/login`; guest `/api/state` returns only the scanned table, hides Wi-Fi password, staff and notifications.
- Guest `PLACE_ORDER`; kitchen login sets `HttpOnly; SameSite=Lax; Secure`, kitchen role/tenant scoping, `start_preparation` and `mark_ready`; manager `mark_served`; guest `CONFIRM_ORDER_RECEIVED`.
- Payment intent creation, signed simulator webhook settlement, persisted `succeeded` state, manager close, invoice JSON and PDF (`application/pdf`).
- `GET /api/tables/qr` allowed for manager, `403` for kitchen; staff session resolution after login; admin reconciliation; logout revokes the server-side session; invalid credentials rejected with `401`; `/api/auth/demo-login` disabled in the production runtime.
- Tenant B: its own manager can sign in, sees only `restaurant-b` state, its own table QR resolves, tenant A's QR token is rejected, tenant A staff credentials cannot authenticate in tenant B, and a guest order is written to tenant B only.

This proves the OpenNext bundle runs the application's server code paths under Workerd with a Supabase-shaped backend. It is **not** proof of a live Supabase deployment: real PostgREST/Auth behaviour, RLS, migration state, quotas and network latency are still unverified, and no Cloudflare account was authenticated.

### 3.6 Cloudflare runtime limitations

- **Live deployment is not verified.** No Cloudflare account authentication, Worker URL or Wrangler login is available here. Passing `npm run cf:build` is not evidence of a successful deployment.
- **Workerd verification used a mock backend.** `npm run preview` does not publish anything. The data-backed checks in 3.5 used a local mock, not an authorised Supabase project.
- **Supabase is still required in production.** The Worker cannot persist to `data/*.json`; there is no writable filesystem.
- **In-memory state is per-isolate.** Local login rate limiting and cached adapter promises are isolate-local. Production auth uses the Supabase-backed session registry and rate limiter from migration `0008`.
- **No R2/D1/DO bindings.** Static assets are served by the assets binding; there is no incremental cache because the app does not use ISR/on-demand revalidation.
- **Windows preview is not fully supported.** OpenNext warns that Windows/WSL is preferred; the local preview used for 3.5 succeeded, but CI should use Linux.
- **Workers Builds.** If GitHub CI deployment is enabled, build variables and secrets must be configured in the Workers Builds dashboard; a local `.env` file is not available there.

---

## 4. Environment variables

Copy `.env.example` to `.env` only when you need a non-default configuration. **Never commit `.env` and never paste secrets into a chat or issue.**

### 4.1 Persistence

| Variable | Purpose | Default when unset |
|---|---|---|
| `DATA_ADAPTER` | `local` or `supabase` | `local` in development; `supabase` in production |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL used by the server adapter | Required for `supabase` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only access to `app_states` | Required for `supabase`; never expose to browser code |
| `SUPABASE_AUTH_ANON_KEY` | Project anon key used by the server-side Supabase Auth sign-in client | Required for staff sign-in with `supabase`; do not expose through browser code |
| `SUPABASE_RESTAURANT_ID` | Tenant row selected by the adapter | `rest_olive_kitchen` |

Set `DATA_ADAPTER=supabase` explicitly for production. The application refuses to use the anon key for server persistence and does not fall back to local storage if Supabase configuration or the connection is invalid. The runtime stores one JSONB snapshot per restaurant in `app_states`; normalized tables in the migrations remain a target schema, not the current read/write path. A restaurant ID other than the demo default must already have a provisioned `app_states` row and matching staff accounts.

### 4.2 Authentication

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

### 4.3 Payments (sandbox only)

| Variable | Purpose | Behaviour when unset |
|---|---|---|
| `PAYMENT_SIMULATOR_SECRET` | HMAC secret for the local signed event simulator | Local simulator default is used by the demo |
| `RAZORPAY_KEY_ID` | **Test** key (`rzp_test_…`) | Sandbox checkout falls back to the local simulator |
| `RAZORPAY_KEY_SECRET` | Razorpay test secret | Same |
| `RAZORPAY_WEBHOOK_SECRET` | Verifies `X-Razorpay-Signature` over the raw body | Razorpay configuration is refused; webhook verification fails closed |
| `PAYMENTS_ALLOW_LIVE` | Must be exactly `true` to allow `rzp_live_` keys | Live keys are refused |

The code refuses `rzp_live_` keys unless `PAYMENTS_ALLOW_LIVE=true` **and** a webhook secret is configured. This build was never given real test credentials, so no live gateway call was made.

### 4.4 Public URLs / QR

| Variable | Purpose | Behaviour when unset |
|---|---|---|
| `PUBLIC_APP_URL` | Base URL embedded in customer QR links | Falls back to the request origin |
| `NEXT_PUBLIC_APP_URL` | Alternative public base URL | Same |
| `NEXT_PUBLIC_MENU_BASE_URL` | Alternative menu base URL | Same |
| `NEXT_PUBLIC_DEMO_MODE` | Shows/hides demo labels | Demo labels shown |

When the resolved base URL is `localhost`/`127.0.0.1`, the admin QR toolkit shows a warning and reports `localhost: true`. A physical phone cannot scan a localhost link; set a reachable URL (for example an HTTPS tunnel) before a device pilot.

---

## 5. Database migrations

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

## 6. Test commands and their servers

| Command | What it does | Port / state |
|---|---|---|
| `npm run typecheck` | `tsc --noEmit` | none |
| `npm run lint` | `eslint .` | none |
| `npm test` | `node --test tests/*.test.mjs` | Spawns `npm run dev` on **3100** and mutates `data/demo-store.json` |
| `npm run test:e2e` | `playwright test` | Spawns `npm run dev` on **3105** and mutates `data/demo-store.json` |
| `npm run build` | OpenNext build; delegates to `next build` via `build:next` | Writes `.next/` and `.open-next/`; no network deployment |
| `npm run build:next` | Plain `next build` | Writes `.next/` only |
| `npm run cf:build` | `opennextjs-cloudflare build` (runs `next build` first) | Writes `.open-next/`; no network deployment |
| `npm run preview` | Cloudflare build + local `wrangler dev` | Serves the Workerd bundle locally; does not publish |

**Do not run `npm test` and `npm run test:e2e` at the same time.** Both mutate the same JSON store and both start servers. Run them sequentially.

The E2E suite is not hermetic: it changes the business type, fulfilment modes, orders and feedback. A `RESET` mutation runs in `afterAll`, but a failed run can leave state behind.

Cloudflare preview must not point at the shared local JSON store. The Workerd checks recorded in 3.5 used a temporary local mock of Supabase PostgREST/Auth; repeat them against an authorised Supabase project (or an equivalent staging sandbox) before a pilot. Without any backend credentials, preview can only smoke-test static assets, pages and middleware redirects.

---

## 7. Production build expectations

`npm run build` and `npm run cf:build` were last observed to compile the Next.js production output and write the OpenNext bundle with no errors; route and bundle counts are recorded in the final deployment report. Build output is intentionally not committed (`.next/`, `.open-next/`).

The OpenNext build writes `.open-next/worker.js`, `.open-next/assets/`, `.open-next/.build/open-next.config.edge.mjs` and the server bundles. `.open-next/`, `.wrangler/`, `.dev.vars` and generated Cloudflare types are gitignored. A successful bundle is **not** proof of deployment.

---

## 8. What is blocked in this environment

| Capability | Blocker |
|---|---|
| Supabase migrations / adapter round-trip / RLS proof | No project URL, keys or `supabase/config.toml` |
| Real Razorpay test-mode checkout | No `rzp_test_` credentials or webhook secret |
| Physical QR scan and printer/PDF sign-off | No reachable public URL and no device/printer |
| Load, penetration and multi-instance tests | Out of scope for the local demo |
| Cloudflare remote deploy, Workers Builds, DNS and custom domain | No Cloudflare account login/approval in this environment |
| Workerd verification against a real Supabase project | No authorised Supabase project credentials; Workerd flows were verified against a temporary local mock instead (see 3.5) |

See `DINELOOP_KNOWN_LIMITATIONS.md` for the full list and `DINELOOP_FINAL_TEST_REPORT.md` for the evidence.
