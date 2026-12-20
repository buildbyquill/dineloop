import { getAdapter, getDataRestaurantId } from '@/lib/data';
import { DomainError } from '@/lib/domain/rules';
import type { StaffRole } from '@/lib/domain/types';
import { isDemoAuthenticationAllowed } from './demo-mode';
import { createSupabaseSessionStore, findSupabaseStaffByAuthUserId } from './supabase-provider';
import { issueSession, resolveSession, revokeSessionToken, type StaffPrincipal, type StaffSession } from './session';
import type { SessionStore } from './session';
import { assertApiAllowed } from './password-enforcement';

export type { StaffSession } from './session';

/** Resolves the verified staff session for a request, or null for guests. */
export async function getStaffSession(request: Request): Promise<StaffSession | null> {
  const adapter = await getAdapter();
  let session: StaffSession | null;
  if (adapter.name === 'local') {
    // The local account store is file-backed and Node-only. Dynamic import
    // keeps it out of the production Cloudflare Worker execution path.
    const { findAccountById } = await import('./accounts');
    session = await resolveSession(request, async (staffId) => {
      const account = await findAccountById(staffId);
      if (!account) return null;
      return {
        ...account,
        mustChangePassword: (account as { mustChangePassword?: boolean }).mustChangePassword === true,
      };
    });
  } else {
    session = await resolveSession(request, findSupabaseStaffByAuthUserId, createSupabaseSessionStore());
  }
  return session?.restaurantId === getDataRestaurantId() ? session : null;
}

export async function getStaffAuthMode(): Promise<'local' | 'supabase'> {
  return (await getAdapter()).name;
}

export async function issueStaffSession(principal: StaffPrincipal) {
  const adapter = await getAdapter();
  const store = adapter.name === 'supabase' ? createSupabaseSessionStore() : undefined;
  return issueSession(principal, store);
}

export async function revokeStaffSession(token: string | null): Promise<void> {
  const adapter = await getAdapter();
  const store: SessionStore | undefined =
    adapter.name === 'supabase' ? createSupabaseSessionStore() : undefined;
  return revokeSessionToken(token, store);
}

/** Throws 401 when signed out and 403 when the staff role is not allowed. */
export async function requireStaff(request: Request, allow?: StaffRole[]): Promise<StaffSession> {
  const session = await getStaffSession(request);
  if (!session) {
    throw new DomainError('UNAUTHENTICATED', 'Staff sign-in is required for this resource.', 401);
  }
  // Fresh account state can re-arm the gate (e.g. after a team password reset),
  // even when the edge token predates that change.
  assertApiAllowed(new URL(request.url).pathname, session);
  if (allow && !allow.includes(session.role)) {
    throw new DomainError('FORBIDDEN', 'Your staff role cannot access this resource.', 403);
  }
  return session;
}

/** Demo-only convenience login, available strictly on the local adapter in development. */
export async function demoAuthEnabled(): Promise<boolean> {
  try {
    const adapter = await getAdapter();
    return isDemoAuthenticationAllowed(process.env, adapter.name);
  } catch {
    return false;
  }
}
