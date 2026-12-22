# 04 - Feature Comparison

## Comparison table

| Feature | Reference Product (RestroSense; observed/reported) | Existing DineLoop (evidence) | Gap | Priority |
|---|---|---|---|---|
| Owner dashboard KPIs (live orders, occupied tables, unpaid bills, today's sales, pending requests) | Present (reported) | Partially present: overview shows sales/orders/active tables/requests/ready (`app/admin/page.tsx`) but KPI set not fully matched/verified | Missing/unclear KPI parity (unpaid bills/setup signals) | P1 |
| Setup checklist (dishes, tables/QR, order flow, UPI) | Present (reported) | Missing | No guided onboarding checklist | P1 |
| Floors/areas/table organization | Present (floors/areas/list+graphical) | Tables only (`RestaurantTable` has no floor/area/capacity; `app/admin/tables`) | Missing floor/area model + floor-plan view | P2 |
| Seating capacity | Present | Missing | No capacity field/use | P2 |
| QR generation per table | Present | Present (`/api/tables/qr`, `/api/tables/[id]/qr`, tokenized QR links) | Needs hardening/UX polish for production | P0 |
| QR print/download/sheet | Present | Partially present (PNG/SVG/data URL/toolkit) | Verify print flow; add takeaway QR | P1 |
| Takeaway QR | Present | Missing | No takeaway mode/entity | P2 |
| Menu categories/items/manual edit | Present | Present/partial (`app/admin/menu`, menu domain/reducer actions) | Needs richer fields and QA | P0 |
| Dietary/cuisine/spice metadata | Present | Missing in domain (`MenuItem` lacks these fields) | Cannot support menu-aware filtering/AI diet answers well | P1 |
| Portions/sizes/add-ons/modifiers | Present | Partially present (generic customization groups/options) | No explicit portion/size UX semantics; limited menu modeling | P1 |
| Daily stock limit per dish | Present | Missing | No per-dish stock limit enforcement | P2 |
| Menu image AI scanner/import | Present (reported; limits unverified) | Missing | Major onboarding gap | P1 |
| Table booking/reservations | Present (Booked/Confirmed/Seated/Cancelled) | Missing | Entire module absent | P2 |
| Order lifecycle (new->kitchen->ready->served/closed) | Present | Partially present (`new/preparing/ready/served/closed`, kitchen/admin flows) | Needs full operational QA; no KOT print | P0 |
| Configurable order approval flow (auto/approve first/approve every/pay first) | Present | Missing | No order-flow policy engine | P1 |
| KOT handling/printing | Present (reported) | Missing/unclear (no KOT print module) | Kitchen ticket print/queue ops missing | P2 |
| Billing/order history | Present | Partially present (orders/admin history, session/order bills, invoices) | Needs reconciliation/discounts/exports | P1 |
| Discounts on bills | Present | Missing | No discount model/permissions/audit | P2 |
| Split/partial payments | Unknown in reference | Missing/unclear | No split payment workflow | P2 |
| Payment methods (UPI; others unknown) | UPI + config (reported) | Sandbox Razorpay/local simulator + cash pending/confirm flows | No production payment setup; India-centric UPI absent; verification gaps | P0 |
| Inventory templates/items/stock/min alerts/cost/supplier/value | Present | Missing | Entire inventory domain absent | P2 |
| Stock deduction/wastage/purchase flows | Unknown/partially observed | Missing | No stock ledger | P3 |
| Void/cancellation audit (KOT cancels, discounts, reprints, who/what/why) | Present (reported) | Missing as module (only order cancellation status) | No audit trail UI/entity | P1 |
| Customer records/segments (Regular/VIP/At-risk/New) | Present | Partially present (basic `CustomerRecord`, loyalty identity) | No segmentation/rules/CRM views | P2 |
| Offers/promotions (BOGO/Happy Hour/min-bill/banners) | Present | Missing | No campaign engine | P2 |
| Loyalty/rewards | Present | Partially present (visit-based loyalty, rewards, redeem) | Different model; limited campaign features | P2 |
| Analytics (sales, orders, avg ticket, discounts, trends, time-of-day, payment mix, food/drinks, dine-in/takeaway) | Present | Partially present (`/admin/analytics` exists; metrics depth unverified) | Missing verified metric definitions/filters/exports | P1 |
| Staff roles (Owner/Floor Manager/Cashier/Kitchen/Waiter) | Present | Partially present (owner/manager/waiter/kitchen types; no cashier/floor manager distinction) | Role model incomplete for real restaurants | P1 |
| Staff invitation/deactivation/permission boundaries | Present/expected | Partially present (staff records/accountStatus, auth) but invite flow unclear | Needs complete staff lifecycle | P1 |
| Settings: profile/logo/hours | Present | Partially present (profile/logo/hours fields exist) | Needs UX/validation hardening | P1 |
| Settings: currency/tax/GST/international | Present but India-leaning | Partial/fixed (`currency INR` fixed; CGST/SGST/IGST) | Not international-ready | P0 (architecture) |
| Settings: UPI IDs / payee | Present | Missing | No UPI config model | P2 (India market) |
| Settings: order flow / GPS guard / anti-tamper / manager PIN | Present/reported | Missing (GPS/anti-tamper/PIN/order-flow modes) | Security/ops controls absent | P2 |
| Settings: subscription/usage/plan limits | Present | Missing | No billing/plan system | P3 |
| Customer visual menu + dish customization + cart | Present | Present/partial (`/menu/[slug]`, cart, item modal, customization groups) | Needs polish, accessibility, metadata | P0 |
| Customer order tracking popup/statuses + sound | Present | Partial (order tracking page exists, notifications/sound settings) | Different UX; realtime/device behavior unverified | P1 |
| AI Chef/menu-aware assistant | Present (reported) | Missing | No AI assistant | P2 |
| Multi-outlet management | Reported/enterprise add-on | Missing (single configured restaurant) | Core SaaS gap | P1 |
| Internationalization (multi-language/currency/timezone) | Partial/claimed "international" on pricing page | Missing/fixed INR | Major product gap | P1 |

## A. Existing strengths (DineLoop)
- Real codebase with clear domain model and typed reducer (`lib/domain/types.ts`, `lib/domain/reducer.ts`, `lib/domain/rules.ts`).
- End-to-end core flow exists in code: menu -> cart -> place order -> kitchen/admin status transitions -> bill/payment intent routes.
- Tokenized table QR links and QR generation endpoints (`lib/domain/qr-token.ts`, `app/api/tables/qr/route.ts`).
- Guest/staff boundary is considered (sanitized guest snapshot, role-derived mutation auth).
- Sandbox payment architecture with intent/verify/webhook/cancel/refund routes exists.
- Cloudflare/OpenNext deployment scripts and Supabase adapter/migrations present.

## B. Missing capabilities (high-value)
- Bookings/reservations.
- Inventory/stock/suppliers.
- Void/cancellation audit log module.
- Promotions/offers/campaigns.
- AI menu image import and customer AI assistant.
- Multi-outlet/tenant SaaS controls.
- Floors/areas/graphical table plan/takeaway QR.
- Internationalization, multi-currency, regional tax/payment abstraction.

## C. Incomplete implementations
- Admin analytics/reporting (depth/filters/exports unverified).
- Staff management lifecycle and role coverage (no cashier; waiter UI removed).
- Settings completeness (currency fixed, no order-flow policies, no outlet model).
- Payment production readiness (sandbox only, failing tests/build signal risk).
- Customer/staff UX quality (mobile/accessibility not audited).

## D. UX improvements needed
- Guided onboarding/setup checklist.
- Clearer operational dashboard KPIs (unpaid bills, delayed orders, pending actions).
- Better customer trust cues: order timeline, payment state clarity, failure recovery.
- Admin workflows for exceptions: cancellations, refunds, reprints, reasons.
- Accessibility/responsive pass on customer menu/cart/order/bill.

## E. Technical improvements needed
- Fix build and lint/test failures before feature expansion.
- Move from single JSON snapshot to queryable relational domain for core entities.
- Introduce tenant/outlet model and scoped authorization.
- Add audit/event log tables for orders/payments/voids/settings changes.
- Add observability, error tracking, and migration/seed discipline.

## F. Differentiation opportunities (summary)
- Fast AI-assisted onboarding with human review and import audit.
- Better "small restaurant operations" UX (simple, reliable, low-training).
- International-ready configuration (currency/tax/payment plugins) from day one of next architecture.
- Trustworthy operations logbook (every critical action traceable).
- Multi-outlet lite for small chains without enterprise complexity.

## Priority rationale
- **P0:** Core order/payment/tenant-safety correctness and architecture blockers.
- **P1:** Commercially expected capabilities for serious pilot (staff roles, analytics, onboarding, menu digitization, billing controls).
- **P2:** Competitive parity modules (bookings/inventory/offers/floor plan).
- **P3:** Scale/monetization/advanced integrations after core reliability.
