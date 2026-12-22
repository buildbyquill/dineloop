# 05 - Architecture Changes

## Implemented
- No major runtime architecture migration performed.

## Evaluated / confirmed
- Current system is single-deployment, one configured restaurant (`SUPABASE_RESTAURANT_ID`), with snapshot persistence (`public.app_states` JSONB / local demo JSON).
- Auth/RBAC and guest scoping are server-side patterns worth retaining.
- Relational multi-tenant migration is required for scale but is high-risk and was not executed.

## Safe improvement made
- Added missing Next.js not-found route (`app/not-found.tsx`) to restore build integrity.

## Proposed target (not implemented)
- Tenant -> outlets -> restaurant resources (tables/menu/orders/payments/staff/customers/audit events).
- Tenant/outlet IDs on every record; server-side authorization and DB RLS.
- Payment provider abstraction and currency/tax configuration models.
