# 05 - Technical Gap Analysis

## Scope
Evidence-backed technical gaps between the current DineLoop codebase and the capabilities implied by the reference product / commercially viable restaurant SaaS.

## 1. Architecture and domain gaps
| Gap | Current evidence | Impact | Priority |
|---|---|---|---|
| Single snapshot JSON storage | `lib/data/supabase-adapter.ts` stores whole snapshot in `public.app_states` row; `LocalDemoAdapter` writes `data/demo-store.json` | Poor queryability, concurrency contention, hard reporting/auditing, migration risk | P0 |
| Single-tenant deployment model | `lib/data/configuration.ts` resolves one `SUPABASE_RESTAURANT_ID`; no tenant provisioning/membership | Cannot onboard multiple restaurants safely | P0 |
| No outlet/branch model | `Restaurant` has no outlet hierarchy; routes/UI assume one restaurant | Blocks multi-outlet and enterprise path | P1 |
| Missing core domains | No booking/inventory/void-audit/promotions entities in `lib/domain/types.ts` | Product parity gap for real operations | P1/P2 |
| Naming drift | Package `tableflow`, brand DineLoop (`package.json`, README/layout) | Confuses deployments/docs/support | P1 |

## 2. Frontend/UI gaps
| Gap | Evidence | Impact | Priority |
|---|---|---|---|
| No onboarding checklist | No checklist component/flow found; reference has 4-step setup | Slower activation | P1 |
| No floor-plan/table map editor | `/admin/tables` exists but no area/floor/capacity/visual map | Weaker table operations UX | P2 |
| No booking/inventory/offers/admin screens | Missing routes under `app/` | Missing modules invisible/unusable | P2 |
| No AI scan/review UI | No import-from-image flow | Manual menu setup friction | P1 |
| Accessibility/responsive unverified | No a11y/responsive audit run | Risk on mobile QR customers | P1 |
| Build currently broken | `npm run build:next` fails with `/_not-found` invariant | Cannot confidently ship | P0 |

## 3. Backend/API gaps
| Gap | Evidence | Impact | Priority |
|---|---|---|---|
| Central reducer doing too much | `lib/domain/reducer.ts` very large mutation switch | Hard to test/maintain; regression risk | P1 |
| No dedicated audit/event log API | Only snapshot state; no audit entities | Cannot support void/reprint/discount accountability | P1 |
| No idempotency model for all critical mutations | `PLACE_ORDER` has requestId concept in type; broader mutation idempotency unclear | Duplicate actions under retries/network issues | P1 |
| No background jobs/worker | Automations/notifications implied in-process (`lib/domain/operations.ts`) | Delayed tasks unreliable without traffic | P2 |
| No public multi-tenant auth/signup APIs | Auth is staff login/session; no restaurant signup/provisioning | No SaaS onboarding | P1 |

## 4. Data/storage gaps
| Gap | Evidence | Impact | Priority |
|---|---|---|---|
| Relational schema underused by runtime | Migrations exist but runtime uses `app_states` JSONB snapshot | Cannot leverage SQL constraints/indexes/reporting | P0 |
| No stock ledger / booking / campaign tables in domain | Missing types/actions | Cannot implement modules cleanly | P1 |
| No media storage strategy documented | image/logo URL fields only | Asset lifecycle/scaling unclear | P2 |
| Local file persistence for demo/session stores | `LocalDemoAdapter`, auth local stores referenced by docs/code | Unsafe for multi-instance/serverless | P1 |

## 5. Auth/security gaps
| Gap | Evidence | Impact | Priority |
|---|---|---|---|
| Auth edge-case test failure | `node --test` tail: forged/expired/unsigned token case expected 401 got 500 | Possible error-handling defect/security hardening gap | P0 |
| No cashier/floor-manager role model | Roles are owner/manager/waiter/kitchen/customer (`types.ts`) | Cannot map real restaurant permissions | P1 |
| No fine-grained permission matrix/audit | Coarse `can()` rules; no audit log | Limited accountability | P1 |
| No rate limiting/CAPTCHA evidence | Not found in quick audit | Abuse risk on public endpoints | P1 |
| No explicit secrets management beyond env | `.env.example` only | Deployment risk | P2 |

## 6. Payments/tax/compliance gaps
| Gap | Evidence | Impact | Priority |
|---|---|---|---|
| Sandbox-only payments | payment routes/settings; no live verification | Cannot take real payments confidently | P0 |
| Fixed INR currency | `Restaurant.currency: 'INR'` (`types.ts`) | Blocks internationalization | P0 |
| India-specific tax labels | CGST/SGST/IGST in settings (`lib/domain/settings.ts`) | Not jurisdiction-flexible | P1 |
| No UPI config despite reference | no UPI fields in domain/settings | India-market parity gap | P2 |
| No invoice/tax compliance per region | generic invoice PDF exists but not jurisdiction-specific | Legal/commercial risk | P1 |

## 7. Reliability/observability gaps
| Gap | Evidence | Impact | Priority |
|---|---|---|---|
| No structured observability | console logging only observed | Hard to diagnose prod issues | P1 |
| Test/build quality gates failing | lint/build/tests failing | Release risk | P0 |
| Generated artifacts in source tree | `landing/.next` exists and is linted | noisy CI, accidental commits | P1 |
| No migration/backup/runbook evidence | migrations exist, no runbook verified | Operational risk | P2 |

## 8. Product/market gaps (technical consequence)
- No AI extraction pipeline (OCR/LLM, review queue, confidence, import logs).
- No booking engine (availability, table assignment, notifications).
- No inventory ledger (recipes, deductions, wastage, suppliers).
- No promotions engine (rules, windows, stacking, eligibility).
- No customer segmentation/CRM workflows.
- No GPS/location policy enforcement.

## Recommended technical direction (high level)
1. Stabilize current build/tests/lint baseline first.
2. Define target relational schema for core domains (restaurant/outlet/table/menu/order/payment/staff/audit).
3. Keep snapshot adapter only as migration/compat layer, not long-term system of record.
4. Add tenant/outlet scoping primitives before new modules.
5. Implement modules as end-to-end vertical slices with auditability and tests.
