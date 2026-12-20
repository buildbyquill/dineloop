import { createHmac, randomUUID } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEMO_RESTAURANT_ID } from '@/lib/domain/seed';
import { DomainError } from '@/lib/domain/rules';
import type { StaffRole } from '@/lib/domain/types';
import { resolveDataAdapterConfiguration } from '@/lib/data/configuration';
import { consumeSharedLoginAttempt } from './shared-rate-limit';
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

export async function authenticateSupabaseStaff(email: string, password: string): Promise<StaffPrincipal | null> {
  const context = getContext();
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
  const { data, error } = await context.client
    .from('staff')
    .select('auth_user_id, name, role, restaurant_id, account_status, must_change_password')
    .eq('auth_user_id', authUserId)
    .eq('restaurant_id', context.restaurantId)
    .eq('account_status', 'active')
    .maybeSingle();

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
    mustChangePassword: data.must_change_password === true,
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
