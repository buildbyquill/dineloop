# 01 - Repository Architecture

## Scope and method
- **Audit type:** Read-only static audit + safe local checks (no code changes, no migrations, no dependency installs, no env edits).
- **Repository inspected:** `C:\Users\MOTILAL PRASAD\Downloads\Dineloop`
- **Date:** 2026-12-22 (local workspace date reported by environment)
- **Evidence sources:** `package.json`, `README.md`, `app/` routes, `app/api/*`, `lib/domain/*`, `lib/data/*`, `lib/auth/*`, `lib/server/*`, `middleware.ts`, `supabase/migrations/*`, `docs/*`, `.env.example`, and safe command results (`npm run typecheck`, `npm run build:next`, background `node --test tests/*.test.mjs`).

## High-level identity
- **Package name:** `tableflow` (`package.json`), while product/docs/branding use **DineLoop** (`README.md`, `app/layout.tsx`, landing components). This naming split is a real branding/identity inconsistency.
- **Product shape (actual):** Single-deployment restaurant QR ordering + kitchen + admin web app. Not a full multi-restaurant SaaS control plane.
- **Primary runtime model:** One configured restaurant/tenant per deployment (`lib/data/configuration.ts` uses `SUPABASE_RESTAURANT_ID` / default demo restaurant; `SupabaseAdapter` reads one `app_states` row).

## Tech stack (evidence)
| Area | Actual implementation | Evidence |
|---|---|---|
| Framework | Next.js 15.5.29 App Router, React 19, TypeScript | `package.json`, `app/layout.tsx` |
| Styling/UI | Tailwind CSS 3.4, Radix primitives, custom UI components, Lucide icons | `package.json`, `components/ui/*`, `tailwind.config.ts` present |
| Charts | Recharts | `package.json`, admin overview uses Recharts |
| Backend/data | Snapshot domain + adapter boundary (`local` / `supabase`) | `lib/data/index.ts`, `lib/data/adapter.ts`, `lib/data/local-adapter.ts`, `lib/data/supabase-adapter.ts` |
| DB (intended) | Supabase Postgres `app_states` JSONB snapshot + auth/session migrations | `supabase/migrations/0001...0010`, `20261219000001_cafe_setup_v2.sql` |
| Auth | Signed HttpOnly staff session cookie, server session records, RBAC, optional Supabase Auth provider | `lib/auth/session.ts`, `lib/auth/permissions.ts`, `lib/auth/supabase-provider.ts`, `middleware.ts` |
| Payments | Razorpay sandbox / local simulator intent+verify+webhook model | `app/api/payments/*`, `lib/payments/*` (present by route), `README.md`, docs |
| QR | `qrcode` package + table QR token routes | `package.json`, `app/api/tables/qr/route.ts`, `app/api/tables/[id]/qr/route.ts`, `lib/domain/qr-token.ts` |
| Deployment | OpenNext Cloudflare + Wrangler scripts | `package.json` scripts (`build`, `preview`, `deploy`, `upload`), `wrangler.jsonc` exists |
| Testing | Node test runner (`tests/*.test.mjs`), Playwright config present | `package.json`, `tests/`, `playwright.config.mjs` |

## Frontend architecture
- **App Router pages:** `app/` contains public/customer pages (`/`, `/menu/[restaurantSlug]`, `/cart`, `/orders/[orderId]`, `/bill/[orderId]`, `/feedback/[orderId]`, `/demo`, `/claim`, `/privacy`, `/terms`), staff pages (`/login`, `/account/password`, `/setup`, `/admin/*`, `/kitchen`).
- **Admin surface:** overview, orders, tables, menu, customers, feedback, analytics, staff, settings (`app/admin/*/page.tsx`).
- **No routes found for:** bookings/reservations, inventory/stock, void/cancellation audit center, offers/campaign builder, KOT-specific page (kitchen board exists), multi-outlet management.
- **State delivery:** Client providers poll `/api/state` (README) and use typed mutations via `/api/mutations`. `SnapshotProvider`/`CartProvider`/`ToastProvider` mounted in root layout.
- **Brand/theme:** CSS variables/data attributes (`data-theme`, `data-brand`) initialized pre-hydration in `app/layout.tsx`; theme presets exist (`lib/theme/presets.ts`).

## Backend/API architecture
- **Single mutation endpoint:** `POST /api/mutations` validates payload, derives actor from verified session (or guest), rejects unauthorized/server-only/payment-settlement mutations, then applies via adapter (`app/api/mutations/route.ts`).
- **Read endpoint:** `GET /api/state` returns full snapshot for verified staff, sanitized scoped snapshot for guests (`app/api/state/route.ts`, `lib/server/scope.ts`).
- **Domain reducer:** Central mutation handling in `lib/domain/reducer.ts` (large reducer) with domain rules in `lib/domain/rules.ts`.
- **Other endpoints:** auth (login/logout/session/signup/demo-login), tables QR, payments (intent/cancel/simulate/verify/webhook/refund), orders bill/invoice, sessions bill, setup slug, wifi, claim, demo-request, health, admin reconciliation.
- **No separate service layer/microservices:** monolith Next.js app with route handlers.

## Data model (actual snapshot domain)
`lib/domain/types.ts` defines core entities:
- `Restaurant`, `RestaurantTable` (includes `qrToken`), `TableSession`, `MenuCategory`, `MenuItem`, `CustomizationGroup/Option`, `Order/OrderItem`, `Payment`, `PaymentIntent`, `NotificationRecord`, `AssistanceRequest`, `Feedback`, `CustomerRecord`, `StaffRecord`, `LoyaltyActivity`, `LoyaltyReward`, `MenuItemPairing`, `RecommendationEvent`.
- **Order lifecycle:** `new -> preparing -> ready -> served -> closed` (also legacy `received`; `cancelled` exists). Payment status separate (`unpaid/cash_pending/pending/paid/failed/refunded`).
- **Business modes:** `restaurant/cafe/bakery` with fulfilment modes `table/counter/pickup` (foundation exists in domain).
- **Not present in domain:** bookings/reservations, inventory items/stock movements/suppliers, KOT print records, void/bill-reprint audit entities, promotions/coupons/campaigns, outlets/branches, taxes by region, multi-currency, delivery integrations.

## Persistence / storage
- **Local mode:** `LocalDemoAdapter` stores JSON snapshot at `data/demo-store.json` (server-side file). Suitable for demo/dev only.
- **Supabase mode:** `SupabaseAdapter` stores snapshot in `public.app_states` keyed by `restaurant_id`, optimistic version lock (`lib/data/supabase-adapter.ts`, `lib/data/optimistic-retry.ts`). Single-row-per-tenant design.
- **Migrations present:** 11 SQL migrations covering initial schema, RLS lockdown, lifecycle changes, loyalty, QR tokens, staff auth sessions, demo tenant removal, service-role grants, cafe setup v2. (Not executed/verified in this audit.)
- **File/image storage:** logo upload/menu image URLs appear supported by setup/menu fields; no dedicated object-storage integration audited beyond code references.

## Authentication, authorization, tenancy
- **Staff auth:** session cookie (`tf_session`), HMAC-signed token, server-side session store, password hashing/change flow (`lib/auth/*`, `middleware.ts`, `/account/password`).
- **RBAC:** domain `can/assertCan` + API permission checks (`lib/domain/rules.ts`, `lib/auth/permissions.ts`). Roles: owner/manager/waiter/kitchen (+ customer as guest actor).
- **Guest scope:** guest snapshot is sanitized and scoped by presented table token/guest token/order/session binding (`lib/server/scope.ts`, `lib/domain/qr-token.ts`).
- **Tenancy:** effectively single configured restaurant. No tenant provisioning, no subdomain/host routing, no membership model for multiple restaurants.

## Integrations / environment
- **Configured by env:** Supabase URL/service role/anon key/restaurant id, session secret, demo auth flags, payment simulator/Razorpay test secrets/webhook secret, public app URL. (`.env.example`)
- **Observability/analytics:** no dedicated external observability integration found in quick audit; logs use console.
- **External services in code paths:** Supabase, Razorpay sandbox, QR generation, optional Google Maps review URL field.

## Deployment/build/test infrastructure
- **Scripts:** dev/build/build:next/start/lint/typecheck/test/test:e2e/cf build-preview-deploy-upload (`package.json`).
- **Deployment target:** Cloudflare Workers via OpenNext (`wrangler.jsonc`, `open-next.config.ts` present).
- **Safe checks run:**
  - `npm run typecheck` - PASS (exit 0).
  - `npm run build:next` - FAIL (Next.js build error: `Invariant: no direct app page entry found for /_not-found` after lint/type warnings were shown).
  - `node --test tests/*.test.mjs` - FAIL (background run exited 1; visible tail shows `forged, expired and unsigned session tokens are rejected` expected 401 got 500; full count not captured in tail).
  - `npm run lint` - FAIL (exit 1; 371 problems reported, 24 errors/347 warnings, many from `landing/.next` generated artifacts and some from landing/tests source).

## Architectural risks / constraints
1. **Single JSON snapshot per restaurant** simplifies demo but limits concurrency, querying, reporting, and multi-tenant scale.
2. **Single-tenant deployment model** blocks SaaS onboarding/multi-client operations.
3. **Mixed product naming (TableFlow/DineLoop)** creates deployment/docs/brand confusion.
4. **Generated `.next` artifacts inside `landing/` pollute lint** and distort quality signals.
5. **Build/test failures on current workspace state** mean release confidence is currently low.
