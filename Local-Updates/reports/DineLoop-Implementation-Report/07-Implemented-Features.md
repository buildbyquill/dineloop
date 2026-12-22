# 07 - Implemented Features / Fixes

## P0 fixes implemented (this pass)
1. **Fixed Next.js build failure (`/_not-found` invariant)**
   - Added `app/not-found.tsx` with a branded, accessible fallback page.
   - Result: `npm run build:next` passes.

2. **Fixed lint signal / excluded generated-unrelated artifacts**
   - Updated `eslint.config.mjs` ignores to include `landing/**`, `restroflow/**`, `DineLoop-Audit/**`, `DineLoop-Implementation-Report/**`.
   - Result: lint no longer scans generated `landing/.next` noise.

3. **Fixed real lint warnings in app/test source**
   - `app/admin/page.tsx`: removed unused `Clock3` import and unused `activeOrders` block.
   - `app/admin/orders/page.tsx`: removed unused Tabs imports.
   - `app/menu/[restaurantSlug]/page.tsx`: removed unused `formatINR`/`removeLine` usages.
   - `tests/api.test.mjs`: removed/adjusted unused variables flagged by lint.

## Not implemented
- No fake features added.
- No DB migrations.
- No multi-tenant architecture migration.
- No new payment/AI/booking/inventory modules.
