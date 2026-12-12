# DineLoop Environment Setup

The complete local toolchain, authentication, payment-sandbox, QR, and migration guide is maintained in [DINELOOP_ENVIRONMENT_SETUP.md](../DINELOOP_ENVIRONMENT_SETUP.md). This page records the production persistence settings and security requirements.

## Adapter settings

| Variable | Requirement |
|---|---|
| `DATA_ADAPTER` | Set to `supabase` in production. Set to `local` for the JSON demo store. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL; required for Supabase mode. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only service-role secret; required for Supabase mode. Never use the anon key for `app_states`. |
| `SUPABASE_AUTH_ANON_KEY` | Required for Supabase staff sign-in; used server-side only for Supabase Auth email/password verification. |
| `SUPABASE_RESTAURANT_ID` | Restaurant ID that the server adapter is allowed to read/write. Defaults to `rest_olive_kitchen`. |

Development defaults to `LocalDemoAdapter` when no service-role credentials are configured. Production defaults to Supabase and fails closed if the URL or service-role key is absent. Connection failures are surfaced; there is no silent fallback to a local store.

## Provisioning and access boundaries

Apply migrations `0001`–`0008` only to an authorised Supabase project after reviewing their status. Migration `0002_lock_down_app_states.sql` must be applied before exposing the app: it enables and forces RLS, revokes `anon`/`authenticated` access, grants the server-side `service_role`, and removes `app_states` from Realtime. Migration `0008_staff_auth_sessions.sql` adds owner-provisioned Supabase Auth identity links, server-only sessions, and a shared rate-limit RPC; it does not create staff identities. Browser code must use the application API and must never receive the service-role key or raw `app_states`.

For staff sign-in, link each provisioned Auth user to an active staff row in the configured restaurant. The app reads role and tenant scope from that row, not from browser input. `SESSION_SECRET` must be a high-entropy shared value across production instances. Login attempts are limited to 10 per IP/email over a rolling 10-minute window.

The selected restaurant must exist and have a provisioned snapshot before changing `SUPABASE_RESTAURANT_ID` away from the demo tenant. Live migration and RLS verification require staging credentials and are not claimed by local tests.
