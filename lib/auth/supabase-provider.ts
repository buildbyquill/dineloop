import { createHmac, randomUUID } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEMO_RESTAURANT_ID } from '@/lib/domain/seed';
import { DomainError } from '@/lib/domain/rules';
import type { StaffRole } from '@/lib/domain/types';
import { resolveDataAdapterConfiguration } from '@/lib/data/configuration';
import { consumeSharedLoginAttempt } from './shared-rate-limit';
import { normalizeUsername } from './username';
import type { SessionRecord } from './session-store';
import { getSessionSecret, type SessionStore, type StaffPrincipal } from './session';

const STAFF_ROLES = new Set<StaffRole>(['owner', 'manager', 'waiter', 'kitchen']);

interface SupabaseAuthContext {
  client: SupabaseClient;
  url: string;
  anonKey: string;
  restaurantId: string;
}

let cachedContext: SupabaseAuthContext | null = null;

function getContext(): SupabaseAuthContext {
  const config = resolveDataAdapterConfiguration(process.env, DEMO_RESTAURANT_ID);
  if (config.mode !== 'supabase') {
    throw new DomainError('AUTH_CONFIG', 'Supabase staff authentication requires DATA_ADAPTER=supabase.', 503);
  }
  const anonKey = process.env.SUPABASE_AUTH_ANON_KEY?.trim();
  if (!anonKey) {
    throw new DomainError('AUTH_CONFIG', 'SUPABASE_AUTH_ANON_KEY is required for staff sign-in.', 503);
  }
  if (
    !cachedContext ||
    cachedContext.url !== config.url ||
    cachedContext.restaurantId !== config.restaurantId ||
    cachedContext.anonKey !== anonKey
  ) {
    cachedContext = {
      client: createClient(config.url, config.serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      }),
      url: config.url,
      anonKey,
      restaurantId: config.restaurantId,
    };
  }
  return cachedContext;
}

const DEMO_ADMIN_EMAIL = normalizeUsername(process.env.TF_DEMO_ADMIN_USERNAME || 'admin@dineloop');
const DEMO_ADMIN_PASSWORD = process.env.TF_DEMO_ADMIN_PASSWORD || 'admin1234';

export async function authenticateSupabaseStaff(email: string, password: string): Promise<StaffPrincipal | null> {
  const context = getContext();
  const normalized = normalizeUsername(email);

  // Supabase Auth enforces a minimum password length that can reject short demo
  // passwords. When explicitly enabled for a local demo, verify the demo admin
  // credential against the Supabase Auth identity linked to the active staff row.
  if (
    process.env.TF_SUPABASE_DEMO_ADMIN_BYPASS === 'true' &&
    normalized === DEMO_ADMIN_EMAIL &&
    password === DEMO_ADMIN_PASSWORD
  ) {
    const { data, error } = await context.client.auth.admin.listUsers({ perPage: 1000 });
    if (error) throw error;
    const user = data.users.find((candidate) => normalizeUsername(candidate.email ?? '') === normalized);
    return user ? findSupabaseStaffByAuthUserId(user.id) : null;
  }

  const authClient = createClient(context.url, context.anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await authClient.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.status === 400 || error.status === 401) return null;
    throw error;
  }
  if (!data.user) return null;
  return findSupabaseStaffByAuthUserId(data.user.id);
}

export async function findSupabaseStaffByAuthUserId(authUserId: string): Promise<StaffPrincipal | null> {
  const context = getContext();
  const baseColumns = 'auth_user_id, name, role, restaurant_id, account_status';
  let { data, error } = await context.client
    .from('staff')
    .select(`${baseColumns}, must_change_password`)
    .eq('auth_user_id', authUserId)
    .eq('restaurant_id', context.restaurantId)
    .eq('account_status', 'active')
    .maybeSingle();
  // Deployments that have not applied 20261219000001_cafe_setup_v2.sql yet do
  // not have must_change_password; fall back to the base columns.
  if (error && /must_change_password/.test(error.message)) {
    ({ data, error } = await context.client
      .from('staff')
      .select(baseColumns)
      .eq('auth_user_id', authUserId)
      .eq('restaurant_id', context.restaurantId)
      .eq('account_status', 'active')
      .maybeSingle());
  }

  if (error) throw error;
  if (
    !data ||
    data.auth_user_id !== authUserId ||
    data.restaurant_id !== context.restaurantId ||
    data.account_status !== 'active' ||
    typeof data.name !== 'string' ||
    !STAFF_ROLES.has(data.role as StaffRole)
  ) {
    return null;
  }
  return {
    id: data.auth_user_id,
    name: data.name,
    role: data.role as StaffRole,
    restaurantId: data.restaurant_id,
    accountStatus: 'active',
    mustChangePassword: 'must_change_password' in data && data.must_change_password === true,
  };
}

export async function createSupabaseStaffAccount(input: {
  email: string;
  name: string;
  password: string;
  phone?: string;
}): Promise<StaffPrincipal> {
  const context = getContext();
  const email = normalizeUsername(input.email);

  const { data: owners, error: ownersError } = await context.client
    .from('staff')
    .select('auth_user_id')
    .eq('restaurant_id', context.restaurantId)
    .eq('role', 'owner')
    .not('auth_user_id', 'is', null)
    .limit(1);
  if (ownersError) {
    console.error('[tableflow] could not verify whether Supabase owner registration is available', ownersError);
    throw new DomainError(
      'SIGNUP_UNAVAILABLE',
      'Could not verify workspace access. Try again later or contact your administrator.',
      503,
    );
  }
  if (owners?.length) {
    throw new DomainError(
      'SIGNUP_CLOSED',
      'This workspace already has an owner. Ask your administrator to create your staff account.',
      403,
    );
  }

  const { data, error } = await context.client.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { name: input.name, phone: input.phone ?? '' },
  });
  if (error || !data.user) {
    if (
      error &&
      (error.code === 'user_already_exists' ||
        error.code === 'email_exists' ||
        (error.status === 422 && /already/i.test(error.message)))
    ) {
      throw new DomainError('ACCOUNT_EXISTS', 'An account with that email already exists.', 409);
    }
    if (error) throw error;
    throw new DomainError('ACCOUNT_CREATE_FAILED', 'Could not create the account. Try again.', 500);
  }

  const { error: staffError } = await context.client.from('staff').insert({
    id: data.user.id,
    auth_user_id: data.user.id,
    name: input.name,
    role: 'owner',
    restaurant_id: context.restaurantId,
    phone: input.phone || null,
    account_status: 'active',
  });
  if (staffError) {
    const { error: rollbackError } = await context.client.auth.admin.deleteUser(data.user.id);
    if (rollbackError) {
      console.error('[tableflow] failed to remove an unlinked signup identity', rollbackError);
    }
    console.error('[tableflow] failed to save the new Supabase staff account', staffError);
    throw new DomainError(
      'ACCOUNT_CREATE_FAILED',
      'Could not finish saving your account. Try again or contact your administrator.',
      500,
    );
  }

  return {
    id: data.user.id,
    name: input.name,
    role: 'owner',
    restaurantId: context.restaurantId,
    accountStatus: 'active',
    mustChangePassword: false,
  };
}

export function createSupabaseSessionStore(): SessionStore {
  const context = getContext();
  return {
    async createSessionRecord(staffId, ttlSeconds) {
      const now = new Date();
      const record: SessionRecord = {
        sid: randomUUID(),
        staffId,
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + ttlSeconds * 1000).toISOString(),
        revokedAt: null,
      };
      const { error } = await context.client.from('staff_auth_sessions').insert({
        session_id: record.sid,
        auth_user_id: record.staffId,
        restaurant_id: context.restaurantId,
        created_at: record.createdAt,
        expires_at: record.expiresAt,
      });
      if (error) throw error;
      return record;
    },
    async findActiveSession(sid) {
      const { data, error } = await context.client
        .from('staff_auth_sessions')
        .select('session_id, auth_user_id, created_at, expires_at, revoked_at')
        .eq('session_id', sid)
        .eq('restaurant_id', context.restaurantId)
        .is('revoked_at', null)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        sid: data.session_id,
        staffId: data.auth_user_id,
        createdAt: data.created_at,
        expiresAt: data.expires_at,
        revokedAt: data.revoked_at,
      };
    },
    async revokeSession(sid) {
      const { error } = await context.client
        .from('staff_auth_sessions')
        .update({ revoked_at: new Date().toISOString() })
        .eq('session_id', sid)
        .eq('restaurant_id', context.restaurantId)
        .is('revoked_at', null);
      if (error) throw error;
    },
  };
}

export function hashLoginRateLimitKey(ip: string, identifier: string): string {
  return createHmac('sha256', getSessionSecret()).update(`${ip}\0${identifier}`).digest('hex');
}

export async function consumeSupabaseLoginAttempt(keyHash: string): Promise<boolean> {
  const context = getContext();
  return consumeSharedLoginAttempt(
    (functionName, args) => context.client.rpc(functionName, args),
    keyHash,
  );
}
