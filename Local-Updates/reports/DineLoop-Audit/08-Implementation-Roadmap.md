# 08 - Implementation Roadmap

## Planning basis
- Based on current code audit + RestroSense reference observations.
- No implementation started. No arbitrary dates; estimates are complexity/risk.
- Priorities: P0 critical, P1 high, P2 medium, P3 later.

## Phase 0 - Existing foundation (stabilize before expansion)
**Goal:** make current product trustworthy enough to build on.

| Feature / work | Priority | Dependencies | Technical requirements | DB/API/UI changes | Security/acceptance criteria | Complexity | Risks |
|---|---|---:|---|---|---|---|---|
| Fix build failure (`/_not-found` invariant) | P0 | none | debug Next build, routes/app entry | maybe add/fix not-found route/app structure | `npm run build:next` passes | M | hidden routing issue |
| Fix lint signal | P0 | none | exclude generated `landing/.next` or clean artifacts; fix real lint errors | eslint config / cleanup | `npm run lint` passes or only known warnings | S/M | masking real issues |
| Fix failing auth test / 500 on invalid tokens | P0 | test repro | harden token decode/session paths | auth middleware/session code (later phase) | invalid/expired/unsigned token returns 401/403 as designed; tests pass | M | auth regression |
| CI quality gate baseline | P0 | above fixes | run typecheck/lint/test/build in CI | CI config/scripts | green pipeline required for merge | S | flaky tests |
| Product identity cleanup | P1 | none | decide DineLoop vs TableFlow naming | package/docs/UI/env naming alignment | consistent branding and deployment naming | S | broken links/scripts |
| Architecture decision record | P0 | audit review | decide snapshot->relational migration strategy | docs/ADR | approved target schema and tenancy model | S | wrong early decision |

## Phase 1 - Core restaurant operations (commercial MVP core)
**Goal:** complete, reliable dine-in QR ordering for one restaurant/outlet.

| Feature / work | Priority | Dependencies | Technical requirements | DB/API/UI changes | Security/acceptance criteria | Complexity | Risks |
|---|---|---:|---|---|---|---|---|
| Relational core schema (restaurant/outlet/table/menu/order/payment/staff) | P0 | Phase 0 ADR | SQL schema, migrations, repository layer | Supabase tables/RLS/indexes; adapter rewrite | CRUD + constraints tested; tenant keys enforced | L | migration complexity |
| Tenant/outlet scoping | P0 | schema | tenant_id/outlet_id on all records; server-side scoping | API guards, middleware/context | cross-tenant access tests fail/blocked | L | data leak if missed |
| Menu + categories + modifiers hardening | P0 | schema | validation, pricing rules, availability | admin menu UI/API | create/edit/publish/order flow works E2E | M | data migration |
| Tables + QR + setup checklist | P1 | schema | setup wizard, QR tokens, printable sheet | tables UI/API, onboarding checklist | scan->menu->order works on mobile | M | QR URL/env mistakes |
| Order lifecycle + kitchen board | P0 | menu/tables | robust state machine, idempotency, realtime/polling | order APIs/UI/kitchen | no invalid transitions; duplicate submits safe | M/L | race conditions |
| Billing + sandbox payment + cash | P0 | orders | payment provider interface, receipts/invoices | bill/payment APIs/UI | order/payment states reconcile; refunds/cancel handled | L | payment edge cases |
| Staff roles & basic permissions (owner/manager/kitchen/waiter/cashier) | P1 | auth | role matrix, invites/disable | staff UI/API | unauthorized actions blocked server-side | M | permission gaps |
| Observability/error handling | P1 | core flows | structured logs, error IDs, monitoring | server wrappers/UI error states | failures diagnosable in logs | M | noisy logs |

## Phase 2 - Staff and kitchen operations
**Goal:** make service/kitchen workflows usable during real shifts.

| Feature / work | Priority | Dependencies | Technical requirements | DB/API/UI changes | Security/acceptance criteria | Complexity | Risks |
|---|---|---:|---|---|---|---|---|
| Waiter/floor workflow (requests, serve, table actions) | P1 | Phase 1 roles/orders | role-specific UI, notifications | waiter UI or admin mobile mode | waiter can only handle assigned actions | M | role confusion |
| KOT/print queue (optional printer integration) | P2 | orders/kitchen | print templates, retry queue | KOT records/API/printer settings | ticket generated once, reprint audited | M/L | hardware variance |
| Configurable order flow (auto/approve first/approve every/pay first) | P1 | orders/payments | policy engine per outlet | settings UI/API/domain rules | each mode has E2E tests | M | complex states |
| Delay/escalation automation | P2 | orders/notifications | background worker/cron | jobs table, notifications | delayed orders flagged reliably | M | missed jobs |
| Shift dashboard (unpaid/delayed/pending) | P1 | reporting events | real-time metrics queries | admin dashboard UI/API | KPIs match underlying records | M | wrong metrics |

## Phase 3 - Restaurant management
**Goal:** operational control and business insights.

| Feature / work | Priority | Dependencies | Technical requirements | DB/API/UI changes | Security/acceptance criteria | Complexity | Risks |
|---|---|---:|---|---|---|---|---|
| Void/cancellation/reprint/discount audit | P1 | orders/payments/staff roles | immutable audit events, reason codes | audit tables/APIs/admin UI | every critical action has actor/reason/time | M | incomplete coverage |
| Bookings/reservations | P2 | tables/outlets | booking model, status transitions, availability rules | bookings UI/API/tables | no double-booking; status flow tested | M/L | edge cases |
| Inventory basic (items, stock, min alert, suppliers) | P2 | menu schema | stock ledger, adjustments, permissions | inventory tables/UI/APIs | stock cannot go negative silently; audit trail | L | complexity creep |
| Offers/loyalty campaigns | P2 | customers/orders | rules engine, eligibility, limits | promo tables/UI/APIs | discounts calculated server-side and auditable | M/L | promo abuse |
| Analytics/reporting v1 | P1 | relational orders/payments | metric definitions, date filters, exports | reporting queries/UI/CSV export | numbers reconcile with transactions | M | bad formulas |
| Customer CRM basics | P2 | orders/payments/consent | identity matching, segments, consent flags | customers UI/API | PII access controlled; opt-in tracked | M | privacy risk |

## Phase 4 - AI and differentiation
**Goal:** reduce setup time and improve customer discovery safely.

| Feature / work | Priority | Dependencies | Technical requirements | DB/API/UI changes | Security/acceptance criteria | Complexity | Risks |
|---|---|---:|---|---|---|---|---|
| AI menu image import (review-first) | P1 | menu schema, storage | OCR/vision provider, extraction schema, confidence scoring | upload/review/import UI+API | human approval required before publish; import log stored | L | inaccurate extraction |
| Menu QA assistant for admin (import corrections) | P2 | AI import | validation suggestions, duplicate detection | admin review UI | no silent overwrites | M | confusing UX |
| Customer AI menu assistant (grounded) | P2 | structured menu data | retrieval over menu only, safety filters | chat UI/API | answers cite menu items; no hallucinated prices | M/L | wrong answers |
| Recommendation rules (non-AI first) | P2 | orders/menu analytics | deterministic pairings/add-ons | settings/UI | measurable CTR/add-on rate | M | noisy recs |

## Phase 5 - International readiness
**Goal:** launch safely in selected non-India market(s).

| Feature / work | Priority | Dependencies | Technical requirements | DB/API/UI changes | Security/acceptance criteria | Complexity | Risks |
|---|---|---:|---|---|---|---|---|
| Currency/locale/timezone support | P0/P1 | schema refactor | currency code, locale formatting, outlet timezone | settings/UI/domain/utils | totals/timestamps correct per locale | M | formatting bugs |
| Tax engine abstraction | P1 | billing schema | configurable tax components/rules | tax settings/API/invoices | tax totals correct for test cases | M/L | compliance errors |
| Payment provider abstraction + 1st intl provider | P1 | payments refactor | provider interface + webhooks/refunds | payment config/APIs | end-to-end paid/refund flows pass | L | provider differences |
| Localization framework (UI) | P2 | UI audit | i18n library/messages | translation files/UI | key screens translated; fallback safe | M | partial translations |
| Privacy/compliance workflows | P1 | tenant/user models | consent/retention/export/delete | admin/legal pages/APIs | requests auditable and scoped | M | legal gaps |
| Multi-outlet management | P1 | tenant model | outlet hierarchy, per-outlet configs | outlet switcher/UI/APIs | data isolated by outlet | L | permission bugs |

## Recommended "next build" sequence (minimum)
1. Phase 0 all P0.
2. Phase 1 P0 items only (schema/tenancy/orders/payments).
3. Phase 2 P1 order-flow + shift dashboard.
4. Phase 3 P1 audit + analytics reconciliation.
5. Phase 4 P1 AI menu import (after core is stable).
