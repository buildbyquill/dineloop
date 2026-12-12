# DineLoop Supabase Verification Report

## Status

Supabase adapter configuration, server-only JSONB access, tenant scoping, conflict retries, and documentation are implemented. The live staging migration and RLS verification are **BLOCKED** because no authorised Supabase project URL, service-role key, database URL, or `supabase/config.toml` was available. No live migration or database operation was attempted.

## Migration status

| Migration | Status in this environment |
|---|---|
| `0001_initial.sql` | Unverified; project status unavailable |
| `0002_lock_down_app_states.sql` | Unverified; project status unavailable |
| `0003_served_response.sql` | Unverified; project status unavailable |
| `0004_integrated_lifecycle.sql` | Unverified; project status unavailable |
| `0005_mvp_fulfilment_and_loyalty_orders.sql` | Unverified; project status unavailable |
| `0006_recommendations_and_refunds.sql` | Unverified; project status unavailable |
| `0007_table_qr_tokens.sql` | Unverified; project status unavailable |

Migration files were audited but not modified. The remote migration history could not be queried, so the set of pending migrations is unknown. The runtime continues to read/write the existing JSONB `app_states` architecture; normalized tables remain a target schema.

## RLS and tenant-isolation evidence

- Source review of `0002_lock_down_app_states.sql` confirms it enables and forces RLS, revokes all table privileges from `anon` and `authenticated`, grants the service role, and removes `app_states` from the Realtime publication.
- Automated contract tests assert those migration statements. A mocked PostgREST API test exercises both adapters, verifies requests carry only the configured service-role key, and runs two configured restaurant scopes against separate snapshot rows. It confirms restaurant A cannot read restaurant B's table token/data, and a write through tenant B does not change tenant A's row.
- These are migration-source and mock-service results, **not** live RLS evidence. Database-enforced denial and cross-tenant isolation on the authorised Supabase project remain unverified.

## Code and configuration

- `DATA_ADAPTER=supabase` requires `NEXT_PUBLIC_SUPABASE_URL` and server-only `SUPABASE_SERVICE_ROLE_KEY`; the anon key is not used for server persistence.
- Production defaults to Supabase and fails closed on missing configuration or connection errors. Development/tests retain `LocalDemoAdapter`.
- Each Supabase process is scoped to `SUPABASE_RESTAURANT_ID`; stored snapshot identity is validated before use.
- Optimistic version conflicts retry up to five times with small jitter; exhaustion returns HTTP 409. Order-number allocation is recomputed from the latest snapshot on each attempt.
- Browser state refresh uses API polling and has no direct `app_states` Realtime subscription.

## Verification results

| Command | Result |
|---|---|
| `npm test` | **91 passed, 0 failed** (includes API tests, Supabase adapter mock, tenant isolation, RLS contract, and retry tests) |
| `npm run test:e2e` | **3 passed, 0 failed** |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed: 0 errors, 6 existing warnings |
| `npm run build` | Passed |

## Remaining blockers

1. Provide the authorised staging project URL, service-role key, database connection details, and project configuration.
2. Verify migration history/status before applying `0001`–`0007`; then apply pending migrations without editing already-applied files.
3. Execute database-backed RLS tests as `anon`, `authenticated`, and `service_role`, including two separately provisioned restaurants and attempted cross-tenant reads/writes.
4. Verify the production adapter against staging and capture migration/RLS evidence. No live Supabase outcome is claimed here.
