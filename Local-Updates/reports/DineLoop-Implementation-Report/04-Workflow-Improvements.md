# 04 - Workflow Improvements

## Implemented in this pass
- **Stability workflow fix (build/routing):** added a real `app/not-found.tsx` page so Next.js has a valid not-found entry. This fixes the production build invariant failure.
- **Quality workflow fix (lint signal):** scoped ESLint ignores to exclude unrelated/generated workspace folders (`landing/**`, `restroflow/**`, audit/report folders) so lint reflects DineLoop app code.

## Not implemented (requires product/architecture work)
- Onboarding checklist, booking/inventory/voids/offers/loyalty-campaign workflows, AI menu scan, AI assistant, takeaway/floor-plan, order approval modes, GPS guard, multi-outlet management.
- These were not faked with UI-only controls.

## Recommendation
- Next workflow slice: guided setup checklist + order/payment exception handling (cancel/refund/reprint reasons) backed by real domain/audit records.
