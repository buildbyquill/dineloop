-- Cafe setup v2: one-time claim codes and staff password-change fields.
-- The plaintext code is NEVER stored: scripts/new-cafe.mjs writes only code_hash.
CREATE TABLE IF NOT EXISTS public.cafe_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash text NOT NULL UNIQUE,
  restaurant_id text NOT NULL,
  done_for_you boolean NOT NULL DEFAULT false,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cafe_claims ENABLE ROW LEVEL SECURITY;
-- No policies: only the service role (which bypasses RLS) can read or write claims.

-- Production staff identity table.
ALTER TABLE IF EXISTS public.staff
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;

-- Local/legacy account table name, kept in sync for deployments that still use it.
ALTER TABLE IF EXISTS public.staff_accounts
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;
