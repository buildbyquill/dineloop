-- Create claims table
CREATE TABLE IF NOT EXISTS public.cafe_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  code_hash text NOT NULL,
  restaurant_id text NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cafe_claims ENABLE ROW LEVEL SECURITY;

-- Add phone and must_change_password to staff accounts
-- Note: Assuming table is `staff_accounts` based on `lib/auth/accounts.ts` and general structure
ALTER TABLE IF EXISTS public.staff_accounts ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE IF EXISTS public.staff_accounts ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;
