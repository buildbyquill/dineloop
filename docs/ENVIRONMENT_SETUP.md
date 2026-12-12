# DineLoop Environment Setup

The complete local toolchain, authentication, payment-sandbox, QR, and migration guide is maintained in [DINELOOP_ENVIRONMENT_SETUP.md](../DINELOOP_ENVIRONMENT_SETUP.md). This page records the production persistence settings and security requirements.

## Adapter settings

| Variable | Requirement |
|---|---|
| `DATA_ADAPTER` | Set to `supabase` in production. Set to `local` for the JSON demo store. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL; required for Supabase mode. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only service-role secret; required for Supabase mode. Never use the anon key for `app_states`. |
| `SUPABASE_RESTAURANT_ID` | Restaurant ID that the server adapter is allowed to read/write. Defaults to `rest_olive_kitchen`. |

Development defaults to `LocalDemoAdapter` when no service-role credentials are configured. Production defaults to Supabase and fails closed if the URL or service-role key is absent. Connection failures are surfaced; there is no silent fallback to a local store.

## Provisioning and access boundaries

Apply migrations `0001`–`0007` only to an authorised Supabase project after reviewing their status. Migration `0002_lock_down_app_states.sql` must be applied before exposing the app: it enables and forces RLS, revokes `anon`/`authenticated` access, grants the server-side `service_role`, and removes `app_states` from Realtime. Browser code must use the application API and must never receive the service-role key or raw `app_states`.

The selected restaurant must exist and have a provisioned snapshot before changing `SUPABASE_RESTAURANT_ID` away from the demo tenant. Live migration and RLS verification require staging credentials and are not claimed by local tests.
