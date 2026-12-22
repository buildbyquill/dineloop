# 06 - Database Changes

## Implemented
- **None.** No schema changes, no migrations run, no data changes.

## Existing migration inventory (inspected)
- `supabase/migrations/0001_initial.sql`
- `0002_lock_down_app_states.sql`
- `0003_order_received_lifecycle.sql`
- `0004_integrated_lifecycle.sql`
- `0005_mvp_fulfilment_and_loyalty_orders.sql`
- `0006_recommendations_and_refunds.sql`
- `0007_table_qr_tokens.sql`
- `0008_staff_auth_sessions.sql`
- `0009_remove_demo_tenant.sql`
- `0010_service_role_grants.sql`
- `20261219000001_cafe_setup_v2.sql`

## Required before migration (not executed)
- Document current schema/runtime data contracts.
- Design target relational schema + RLS policies.
- Define backfill/rollback plan from snapshot JSON to relational tables.
- Add compatibility layer and tests before cutover.
