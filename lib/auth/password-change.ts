import { hashPassword } from './password';
import { validatePasswordStrength } from './passwords';
import { inferDataAdapterMode } from '@/lib/data/configuration';
import { DomainError } from '@/lib/domain/rules';
import type { StaffRole } from '@/lib/domain/types';
import { readAccounts, withClaimLock, writeAccounts, type ClaimOwnerAccount } from '@/lib/claim/store';

export interface PasswordChangeAccount {
  id: string;
  username: string;
  name: string;
  role: StaffRole;
  restaurantId: string;
  accountStatus: 'active' | 'disabled';
  mustChangePassword?: boolean;
}

export interface PasswordChangeStore {
  getAccount(staffId: string): Promise<PasswordChangeAccount | null>;
  setPassword(staffId: string, newPassword: string): Promise<void>;
}

export interface PasswordChangeInput {
  newPassword?: unknown;
  confirmPassword?: unknown;
}

/**
 * Validates the change before any account is touched. The owner's email and
 * name are included so the same policy as claim and team creation applies.
 */
export function validatePasswordChange(
  input: PasswordChangeInput,
  context: { email?: string; name?: string },
): string {
  const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';
  if (!newPassword) throw new DomainError('VALIDATION_ERROR', 'Enter a new password.', 400);
  if (input.confirmPassword !== newPassword) {
    throw new DomainError('VALIDATION_ERROR', 'Passwords do not match.', 400);
  }
  const result = validatePasswordStrength(newPassword, context);
  if (!result.valid) {
    throw new DomainError('VALIDATION_ERROR', result.error ?? 'Choose a stronger password.', 400);
  }
  return newPassword;
}

const localPasswordChangeStore: PasswordChangeStore = {
  async getAccount(staffId) {
    const accounts = await readAccounts();
    const account = accounts.find((entry) => entry.id === staffId);
    if (!account) return null;
    return {
      id: account.id,
      username: account.username,
      name: account.name,
      role: account.role,
      restaurantId: account.restaurantId,
      accountStatus: account.accountStatus,
      mustChangePassword: account.mustChangePassword === true,
    };
  },
  async setPassword(staffId, newPassword) {
    await withClaimLock(async () => {
      const accounts = await readAccounts();
      await writeAccounts(
        accounts.map((account): ClaimOwnerAccount =>
          account.id === staffId
            ? {
                ...account,
                passwordHash: hashPassword(newPassword),
                mustChangePassword: false,
              }
            : account,
        ),
      );
    });
  },
};

function supabasePasswordChangeStore(url: string, serviceRoleKey: string): PasswordChangeStore {
  return {
    async getAccount(staffId) {
      const { createClient } = await import('@supabase/supabase-js');
      const client = createClient(url, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { data, error } = await client
        .from('staff')
        .select('auth_user_id, name, role, restaurant_id, account_status, must_change_password')
        .eq('auth_user_id', staffId)
        .eq('account_status', 'active')
        .maybeSingle();
      if (error || !data) return null;
      return {
        id: data.auth_user_id as string,
        username: '',
        name: data.name as string,
        role: data.role as StaffRole,
        restaurantId: data.restaurant_id as string,
        accountStatus: 'active',
        mustChangePassword: data.must_change_password === true,
      };
    },
    async setPassword(staffId, newPassword) {
      const { createClient } = await import('@supabase/supabase-js');
      const client = createClient(url, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const updated = await client.auth.admin.updateUserById(staffId, { password: newPassword });
      if (updated.error) {
        throw new DomainError('PASSWORD_UPDATE_FAILED', 'Could not update your password. Try again.', 500);
      }
      const cleared = await client
        .from('staff')
        .update({ must_change_password: false })
        .eq('auth_user_id', staffId);
      if (cleared.error) {
        throw new DomainError('PASSWORD_UPDATE_FAILED', 'Could not finish the change. Try again.', 500);
      }
    },
  };
}

export function defaultPasswordChangeStore(): PasswordChangeStore {
  const config = inferDataAdapterMode(process.env);
  if (config === 'supabase') {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
    return supabasePasswordChangeStore(url, key);
  }
  return localPasswordChangeStore;
}

export interface PasswordChangeResult {
  token: string;
  principal: {
    id: string;
    name: string;
    role: StaffRole;
    restaurantId: string;
  };
}

/**
 * Changes the password, clears the forced-change flag, and issues a fresh
 * session so the temporary-password gate lifts immediately. Injecting `store`
 * and `issue` keeps this testable with an isolated temp data directory.
 */
export async function changeStaffPassword(
  staffId: unknown,
  input: PasswordChangeInput,
  deps: {
    store?: PasswordChangeStore;
    issue?: (principal: {
      id: string;
      name: string;
      role: StaffRole;
      restaurantId: string;
      accountStatus: 'active';
      mustChangePassword: boolean;
    }) => Promise<{ token: string }>;
  } = {},
): Promise<PasswordChangeResult> {
  if (typeof staffId !== 'string' || !staffId) {
    throw new DomainError('UNAUTHENTICATED', 'Sign in to change your password.', 401);
  }
  const store = deps.store ?? defaultPasswordChangeStore();
  const account = await store.getAccount(staffId);
  if (!account || account.accountStatus !== 'active') {
    throw new DomainError('UNAUTHENTICATED', 'Sign in to change your password.', 401);
  }

  const newPassword = validatePasswordChange(input, { email: account.username, name: account.name });
  await store.setPassword(staffId, newPassword);

  const principal = {
    id: account.id,
    name: account.name,
    role: account.role,
    restaurantId: account.restaurantId,
    accountStatus: 'active' as const,
    mustChangePassword: false,
  };
  const issue =
    deps.issue ??
    (async (value) => {
      // Loaded lazily so unit tests can inject a session issuer without
      // pulling the file-backed data adapters into the test process.
      const { issueStaffSession } = await import('./index');
      return issueStaffSession(value);
    });
  const { token } = await issue(principal);
  return {
    token,
    principal: {
      id: principal.id,
      name: principal.name,
      role: principal.role,
      restaurantId: principal.restaurantId,
    },
  };
}
