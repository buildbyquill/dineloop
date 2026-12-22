# 02 - Existing Application Audit (Baseline)

## Repo / baseline
- Branch: `feat/cafe-setup-v2`
- Working tree before this pass: only untracked `landing/`, `restroflow/` (and prior `DineLoop-Audit/`).
- Stack: Next.js 15.5.29 App Router, React 19, TS, Tailwind/Radix, Supabase adapter + local demo adapter, OpenNext/Cloudflare scripts, Node tests + Playwright config.

## Actual implemented surfaces (code evidence)
- Customer: `/`, `/menu/[restaurantSlug]`, `/cart`, `/orders/[orderId]`, `/bill/[orderId]`, `/feedback/[orderId]`, `/demo`, `/claim`.
- Staff: `/login`, `/account/password`, `/setup`, `/admin/*` (overview/orders/tables/menu/customers/feedback/analytics/staff/settings), `/kitchen`.
- API: state + typed mutations, auth, QR, bills/invoices, payments (intent/cancel/simulate/verify/webhook/refund), sessions, setup slug, wifi, claim, demo-request, health, admin reconciliation.
- Domain: restaurant/table/session/menu/customization/order/payment/assistance/feedback/customer/staff/loyalty/notification/pairing/recommendation models; order/payment state machine; tokenized QR; guest snapshot scoping.

## Missing vs reference (major)
- No bookings, inventory, void/reprint audit module, offers/campaigns, AI menu scan, AI customer assistant, floors/areas/graphical plan, takeaway QR, multi-outlet SaaS, GPS guard, international currency/tax/payment abstraction.

## Baseline checks (before fixes)
- `npm run typecheck`: PASS.
- `npm run lint`: FAIL (371 problems; mostly generated `landing/.next` noise + some source issues).
- `npm run build:next`: FAIL (`Invariant: no direct app page entry found for /_not-found`).
- `node --test tests/*.test.mjs`: FAIL (at least 1 failing case observed in earlier run: invalid-session test expected 401 got 500; full count not captured).
