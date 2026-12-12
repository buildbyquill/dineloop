-- Supabase Auth identity links and shared staff-auth state.
-- Staff users must be provisioned and linked by an authorized restaurant owner.
-- This migration does not create, invite, or modify any Auth user.

alter table public.staff
  add column if not exists auth_user_id uuid references auth.users(id) on delete set null;

create unique index if not exists staff_auth_user_id_unique
  on public.staff (auth_user_id)
  where auth_user_id is not null;

create table if not exists public.staff_auth_sessions (
  session_id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  restaurant_id text not null references public.restaurants(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  check (expires_at > created_at)
);

create index if not exists staff_auth_sessions_lookup
  on public.staff_auth_sessions (session_id, restaurant_id, expires_at)
  where revoked_at is null;

alter table public.staff_auth_sessions enable row level security;
alter table public.staff_auth_sessions force row level security;
revoke all on public.staff_auth_sessions from public, anon, authenticated;
grant select, insert, update on public.staff_auth_sessions to service_role;

create table if not exists public.staff_login_rate_limits (
  key_hash text primary key check (key_hash ~ '^[0-9a-f]{64}$'),
  window_start timestamptz not null,
  attempts integer not null check (attempts between 1 and 10)
);

alter table public.staff_login_rate_limits enable row level security;
alter table public.staff_login_rate_limits force row level security;
revoke all on public.staff_login_rate_limits from public, anon, authenticated, service_role;

create or replace function public.consume_staff_login_attempt(p_key_hash text)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_now timestamptz := clock_timestamp();
  v_attempts integer;
begin
  if p_key_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid login rate-limit key';
  end if;

  delete from public.staff_login_rate_limits
  where window_start < v_now - interval '20 minutes';

  insert into public.staff_login_rate_limits (key_hash, window_start, attempts)
  values (p_key_hash, v_now, 1)
  on conflict (key_hash) do update
    set window_start = case
          when public.staff_login_rate_limits.window_start <= excluded.window_start - interval '10 minutes'
            then excluded.window_start
          else public.staff_login_rate_limits.window_start
        end,
        attempts = case
          when public.staff_login_rate_limits.window_start <= excluded.window_start - interval '10 minutes'
            then 1
          else public.staff_login_rate_limits.attempts + 1
        end
    where public.staff_login_rate_limits.window_start <= excluded.window_start - interval '10 minutes'
       or public.staff_login_rate_limits.attempts < 10
  returning attempts into v_attempts;

  return v_attempts is not null;
end;
$function$;

revoke all on function public.consume_staff_login_attempt(text) from public, anon, authenticated;
grant execute on function public.consume_staff_login_attempt(text) to service_role;
