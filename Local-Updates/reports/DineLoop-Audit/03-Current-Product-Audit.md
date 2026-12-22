# 03 - Current Product Audit (DineLoop / TableFlow repo)

## Audit basis
Evidence from source inspection and safe checks. No fixes applied.

## 1. Repository and architecture status
| Audit item | Status | Evidence / notes |
|---|---|---|
| Framework and version | Working end-to-end (dev stack present) | Next.js 15.5.29, React 19, TS 5.9.2 (`package.json`) |
| Frontend architecture | Working end-to-end | App Router pages under `app/*`; shared providers in `app/layout.tsx` |
| Backend/API architecture | Working end-to-end | Route handlers under `app/api/*`; central mutation endpoint `app/api/mutations/route.ts` |
| Database and schema | Partially working | Supabase adapter + 11 migrations exist (`lib/data/supabase-adapter.ts`, `supabase/migrations/*`); runtime not verified against live Supabase |
| Authentication | Partially working | Staff session cookie/HMAC/session store + RBAC (`lib/auth/*`, `middleware.ts`); tests show at least one auth edge failure (see checks) |
| Authorization / roles | Partially working | Domain/API permission checks (`lib/domain/rules.ts`, `lib/auth/permissions.ts`); not fully verified by passing test run |
| File and image storage | Partially working | Logo URL/upload and menu image URL fields exist in setup/menu flows; no dedicated storage service audit |
| Payment integrations | Partially working | Sandbox intent/verify/webhook/cancel/simulate endpoints exist (`app/api/payments/*`); no live gateway verification |
| Notifications | Partially working | Notification model/events and bell UI exist (`lib/domain/types.ts`, `components/admin/notification-bell.tsx`); runtime behavior not fully tested |
| AI integrations | Not implemented | No AI menu scanner/AI chef endpoints or provider integration found in app/lib routes |
| Hosting/deployment assumptions | Partially working | OpenNext Cloudflare scripts/config present (`package.json`, `wrangler.jsonc`); build failed |
| Environment configuration | Partially working | `.env.example` documents vars; no secrets inspected |

## 2. Product surface inventory

### 2.1 Owner dashboard
- Overview metrics: **Partially working**. `app/admin/page.tsx` computes sales/orders/active tables/requests/ready counts; evidence of charts and cards.
- Live orders: **Partially working**. Admin overview/orders pages exist (`app/admin/page.tsx`, `app/admin/orders/page.tsx`).
- Table occupancy: **Partially working**. Derived via sessions/tables in admin overview.
- Unpaid bills: **Unable to verify**. Not clearly surfaced as dedicated KPI in inspected overview snippet.
- Pending requests: **Partially working**. Assistance requests rendered/handled in admin overview.
- Setup checklist: **Not implemented**. No first-run checklist equivalent to reference product found.
- Loading/empty/error states: **Partially working**. `PageSkeleton`/`EmptyState` components used in admin pages.

### 2.2 Tables and QR codes
- Floors and areas: **Not implemented**. `RestaurantTable` has number/label/active/qrToken only (`lib/domain/types.ts`).
- Table creation and editing: **Partially working**. `/admin/tables` and reducer actions (`UPSERT_TABLE`, `DELETE_TABLE`) exist.
- Seating capacity: **Not implemented**. No field in type/schema.
- List view: **Partially working**. Admin tables page exists.
- Floor-plan view: **Not implemented**.
- QR generation: **Working end-to-end (code path)**. `/api/tables/qr` and `/api/tables/[id]/qr` generate QR data/URLs with token (`app/api/tables/qr/route.ts`).
- QR printing: **Partially working**. Toolkit/print sheet mentioned in docs and tables API supports PNG/SVG/data URLs.
- Takeaway QR: **Not implemented**.
- QR-to-outlet/table association: **Partially working**. Table token + table number encoded; single-restaurant only.

### 2.3 Menu
- Categories: **Partially working**. Category type + CRUD actions exist (`MenuCategory`, `UPSERT_CATEGORY`).
- Dish creation/editing: **Partially working**. `/admin/menu`, `UPSERT_MENU_ITEM`, `DUPLICATE_MENU_ITEM`, `DELETE_MENU_ITEM`.
- Pricing: **Partially working**. Integer paise pricing in domain/cart/order totals.
- Availability: **Partially working**. `available` flag + bulk availability action.
- Dietary labels: **Not implemented**. No veg/non-veg/cuisine/spice fields in `MenuItem`.
- Images: **Partially working**. `imageUrl` supported; local/static/upload flow exists in setup/menu.
- Portions and sizes: **Partially working**. Customization groups/options support modifiers (generic), not explicit portion/size domain.
- Add-ons and modifiers: **Partially working**. `CustomizationGroup/Option` and cart pricing support.
- Bulk import: **Partially working**. CSV import (`IMPORT_MENU`, `lib/setup/csv.ts`).
- Menu image scanning / AI extraction: **Not implemented**.

### 2.4 Bookings
- Create/availability/status/notifications/cancellation: **Not implemented**. No booking routes/types/reducer actions found.

### 2.5 Orders and bills
- Customer order submission: **Partially working**. `PLACE_ORDER` mutation, cart/menu routes exist.
- Owner approval: **Not implemented** as configurable approval flow (settings lack approval modes).
- Kitchen/KOT flow: **Partially working**. Kitchen board (`/kitchen`) and order transitions exist; KOT printing not evidenced.
- Waiter flow: **Partially working**. Assistance/request handling exists; dedicated waiter UI removed per README (moved to admin floor ops).
- Order status transitions: **Partially working**. Domain state machine in `lib/domain/rules.ts` / reducer.
- Bill generation: **Partially working**. `/api/sessions/[id]/bill`, `/api/orders/[id]/bill`, invoice PDF routes exist.
- Discounts: **Not implemented** (no discount entity/rules beyond totals structure).
- Payment state: **Partially working**. separate `paymentStatus` + payment intents/records.
- Refund/cancellation: **Partially working**. refund/cancel endpoints and intent refund fields exist; live gateway unverified.
- Order history: **Partially working**. admin orders page and order records.

### 2.6 Inventory
- All inventory features: **Not implemented**. No inventory types/routes/actions found.

### 2.7 Void and cancellation
- Cancelled KOT records / bill reprints / reason capture / approvals: **Not implemented** as dedicated audit module. Order cancellation exists (`cancelled` status) but not full void/reprint accountability system.

### 2.8 Customers
- Customer identity: **Partially working**. `CustomerRecord` stores name/phone/guest token/consent basics.
- Order history: **Unable to verify** (customer-order linkage not fully traced).
- Segments: **Not implemented** (no regular/VIP/at-risk/new diner segmentation logic).
- VIP/regular/at-risk logic: **Not implemented**.
- Consent/privacy controls: **Partially working**. consent fields exist; full privacy workflow not audited.

### 2.9 Offers and loyalty
- Offer types/eligibility/scheduling/coupons/banners: **Not implemented**.
- Loyalty points/rewards: **Partially working**. loyalty settings/activity/rewards/redeem actions exist (`LoyaltySettings`, `REDEEM_LOYALTY_REWARD`).
- Audit/reporting: **Unable to verify**.

### 2.10 Reports and analytics
- Sales overview/order count/avg ticket: **Partially working**. admin analytics/overview pages exist.
- Discounts/time-of-day/payment methods/food-vs-drinks/dine-in-vs-takeaway: **Unable to verify / likely incomplete**. no full report module evidence in domain types.
- Date filters/export: **Unable to verify**.

### 2.11 Staff and roles
- Owner/manager/kitchen roles: **Partially working**. role types + auth/permissions + staff records.
- Floor manager/cashier/waiter as full operational roles: **Partially working / incomplete**. waiter role exists in type but dedicated waiter UI removed; cashier role not present.
- Permission enforcement: **Partially working**. API and domain checks exist.
- Staff invitation and deactivation: **Partially working**. `StaffRecord.accountStatus` exists; invite flow not evidenced.

### 2.12 Settings
- Restaurant profile: **Partially working**. profile fields and update actions exist.
- Outlet profile: **Not implemented** (single restaurant model).
- Currency: **Not implemented / fixed**. `currency: 'INR'` fixed in type.
- Tax: **Partially working**. `taxBps` and breakup CGST/SGST/IGST setting.
- Payment configuration: **Partially working**. sandbox/cash toggles in settings.
- Bill/QR branding: **Partially working**. theme/logo/QR branding fields exist.
- Printing/KOT: **Not implemented / unclear**.
- Order-flow settings: **Not implemented** (no approval/pay-first modes).
- Location restrictions / GPS guard: **Not implemented**.
- Reports/privacy/subscription/usage: **Not implemented / minimal**.

### 2.13 Customer application
- Menu categories and imagery: **Partially working**. menu page/components exist.
- Dish detail/customization/cart: **Partially working**. item modal/cart providers/routes exist.
- Order submission/tracking: **Partially working**. order placement and tracking page exist.
- Notifications/sounds: **Partially working**. notification/sound settings exist; device behavior not verified.
- Payment: **Partially working**. bill page + payment endpoints; sandbox only.
- AI menu assistant: **Not implemented**.
- Mobile responsiveness/accessibility: **Unable to verify** (no responsive/a11y test run).

## 3. End-to-end workflow verification (code-trace based)
| Workflow | Status | Evidence / defects |
|---|---|---|
| Restaurant signup and onboarding | Not implemented | No self-serve signup/onboarding; setup wizard configures existing deployment (`/setup`) |
| Create outlet and configure settings | Not implemented | Single outlet/restaurant model; settings exist but no outlet entity |
| Create floor, area and table | Partially working | Table CRUD exists; floors/areas missing |
| Generate and scan table QR | Partially working | QR generation/token routes exist; physical scan not tested |
| Add menu item manually | Partially working | Admin menu + UPSERT_MENU_ITEM |
| Import menu from image | Not implemented | No AI/OCR import path |
| Customer places an order | Partially working | `PLACE_ORDER` + cart/menu/order routes |
| Order reaches kitchen | Partially working | Kitchen page reads active orders; no KOT printer workflow |
| Staff updates order status | Partially working | `TRANSITION_ORDER` and role checks |
| Customer sees order status | Partially working | order tracking page exists; realtime/polling behavior not fully validated |
| Payment and bill completion | Partially working | bill/invoice/payment endpoints exist; sandbox and test failures reduce confidence |
| Booking creation and seating | Not implemented | no booking module |
| Inventory adjustment | Not implemented | no inventory module |
| Staff role enforcement | Partially working | middleware + permissions + domain checks; failing test indicates edge case issue |
| Report calculation | Unable to verify | analytics UI exists but formulas/accuracy not validated |

## 4. Security, privacy and reliability review
- **Positive evidence:** server-side role derivation in mutations (`/api/mutations`), guest snapshot sanitization (`lib/server/scope.ts`), table QR token matching (`lib/domain/qr-token.ts`), session secret HMAC (`lib/auth/session.ts`), payment settlement separated from public mutation.
- **Risks/gaps:** single JSON snapshot row (contention/scale), file-backed local stores, demo/local fallback complexity, no visible rate limiting/CSP/audit logging review, no multi-tenant isolation beyond single configured restaurant ID, no verified webhook idempotency in live run.
- **Claims not made:** no assertion of PCI/GDPR/DPDP compliance, production security, or payment correctness.

## 5. Quality checks (actual)
| Check | Result | Notes |
|---|---|---|
| Type check (`npm run typecheck`) | Pass | Exit 0 |
| Lint (`npm run lint`) | Fail | Exit 1; 371 problems (24 errors, 347 warnings). Includes generated `landing/.next` artifacts and landing source issues; signal noisy but still failing |
| Unit tests | Not separately identified | Node test suite exists (`tests/*.test.mjs`) |
| Integration/API tests (`node --test tests/*.test.mjs`) | Fail (partial evidence) | Background run exited 1; observed failing case: `forged, expired and unsigned session tokens are rejected` expected 401 got 500. Full suite count unavailable from tail |
| End-to-end tests (Playwright) | Not run | Not executed in this read-only audit |
| Production build (`npm run build:next`) | Fail | `Invariant: no direct app page entry found for /_not-found` |
| Responsive review | Not run | No browser/device test performed |
| Accessibility review | Not run | No a11y audit performed |

## 6. Broken / incomplete / mock / placeholder findings
- **Broken:** production build fails; lint fails; node test suite has at least one failing auth test.
- **Mock/demo:** LocalDemoAdapter + demo store/seed/reset behavior; sandbox/local simulator payment paths; demo request/claim flows.
- **Incomplete:** single-tenant model; staff onboarding/invite; analytics depth; settings (currency/tax jurisdiction/outlet/order flow); waiter/cashier operational completeness.
- **Missing (vs reference):** bookings, inventory, void/bill-reprint audit, offers/campaigns, AI menu scan, AI customer assistant, floors/graphical floor plan, takeaway QR, multi-outlet, GPS guard, internationalization/multi-currency.

## 7. Unknowns
- Real Supabase migration health and RLS behavior in deployed environment.
- Real Razorpay sandbox/live behavior with valid credentials.
- Actual mobile UX quality, accessibility, and performance under load.
- Whether analytics numbers reconcile with payments/refunds/cancellations.
- Print/KOT hardware compatibility.
