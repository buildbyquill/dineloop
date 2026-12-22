import { promises as fs } from 'node:fs';
import path from 'node:path';
import { DEMO_RESTAURANT_ID } from '@/lib/domain/seed';
import { getConfiguredRestaurantId } from '@/lib/data/configuration';
import { DomainError } from '@/lib/domain/rules';
import type { StaffRole } from '@/lib/domain/types';
import { hashPassword, verifyPassword } from './password';
import { normalizeUsername } from './username';

export { normalizeUsername } from './username';

/**
 * Server-only staff credential store.
 *
 * This is the local, credential-free implementation used while no Supabase
 * project is configured. It keeps salted scrypt hashes on the server and is the
 * single source of truth for a staff member's role and restaurant identity.
 * Swapping in Supabase Auth (or any hosted identity provider) means replacing
 * `authenticate()` / `findAccountById()` with provider calls; nothing else in
 * the authorization layer needs to change.
 *
 * The file is intentionally outside every public asset path and is gitignored.
 */
export interface StaffAccount {
  id: string;
  username: string;
  name: string;
  phone?: string;
  role: StaffRole;
  restaurantId: string;
  accountStatus: 'active' | 'disabled';
  passwordHash: string;
  createdAt: string;
}

const ACCOUNTS_PATH = path.join(process.cwd(), 'data', 'staff-accounts.json');

const DEFAULT_PASSWORDS: Record<StaffRole, string> = {
  owner: process.env.TF_SEED_OWNER_PASSWORD || 'demo-owner-pass',
  manager: process.env.TF_SEED_MANAGER_PASSWORD || 'demo-manager-pass',
  waiter: process.env.TF_SEED_MANAGER_PASSWORD || 'demo-manager-pass',
  kitchen: process.env.TF_SEED_KITCHEN_PASSWORD || 'demo-kitchen-pass',
};

function seedAccounts(): StaffAccount[] {
  const now = new Date().toISOString();
  const definitions: Array<{ role: StaffRole; username: string; name: string }> = [
    { role: 'owner', username: 'owner', name: 'Demo Owner' },
    { role: 'manager', username: 'manager', name: 'Demo Manager' },
    { role: 'kitchen', username: 'kitchen', name: 'Demo Kitchen' },
  ];
  return definitions.map((definition) => ({
    id: `staff_account_${definition.role}`,
    username: definition.username,
    name: definition.name,
    role: definition.role,
    restaurantId: getConfiguredRestaurantId(process.env, DEMO_RESTAURANT_ID),
    accountStatus: 'active',
    passwordHash: hashPassword(DEFAULT_PASSWORDS[definition.role]),
    createdAt: now,
  }));
}

let queue: Promise<unknown> = Promise.resolve();

function serialize<T>(work: () => Promise<T>): Promise<T> {
  const run = queue.then(work, work);
  queue = run.catch(() => undefined);
  return run;
}

const DEMO_ADMIN_USERNAME = (process.env.TF_DEMO_ADMIN_USERNAME || 'admin@dineloop').trim().toLowerCase();
const DEMO_ADMIN_PASSWORD = process.env.TF_DEMO_ADMIN_PASSWORD || 'admin1234';
const DEMO_ADMIN_NAME = 'Demo Admin';

function ensureDemoAdminAccount(accounts: StaffAccount[]): { accounts: StaffAccount[]; changed: boolean } {
  const now = new Date().toISOString();
  const existingIndex = accounts.findIndex((account) => normalizeUsername(account.username) === DEMO_ADMIN_USERNAME);
  const base = existingIndex >= 0 ? accounts[existingIndex] : null;
  const canonical: StaffAccount = {
    id: base?.id ?? 'staff_account_demo_admin',
    username: DEMO_ADMIN_USERNAME,
    name: base?.name || DEMO_ADMIN_NAME,
    role: 'owner',
    restaurantId: base?.restaurantId ?? getConfiguredRestaurantId(process.env, DEMO_RESTAURANT_ID),
    accountStatus: 'active',
    passwordHash: hashPassword(DEMO_ADMIN_PASSWORD),
    createdAt: base?.createdAt ?? now,
  };

  if (existingIndex < 0) return { accounts: [canonical, ...accounts], changed: true };

  const existing = accounts[existingIndex];
  const same =
    existing.username === canonical.username &&
    existing.name === canonical.name &&
    existing.role === canonical.role &&
    existing.accountStatus === canonical.accountStatus &&
    existing.restaurantId === canonical.restaurantId &&
    verifyPassword(DEMO_ADMIN_PASSWORD, existing.passwordHash);
  if (same) return { accounts, changed: false };

  const next = [...accounts];
  next[existingIndex] = { ...existing, ...canonical, id: existing.id, createdAt: existing.createdAt };
  return { accounts: next, changed: true };
}

async function readAll(): Promise<StaffAccount[]> {
  try {
    const raw = await fs.readFile(ACCOUNTS_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StaffAccount[];
    if (!Array.isArray(parsed) || parsed.length === 0) throw new Error('Empty staff store');
    const ensured = ensureDemoAdminAccount(parsed);
    if (ensured.changed) {
      await fs.mkdir(path.dirname(ACCOUNTS_PATH), { recursive: true });
      await fs.writeFile(ACCOUNTS_PATH, JSON.stringify(ensured.accounts, null, 2), 'utf8');
    }
    return ensured.accounts;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== 'ENOENT') {
      console.warn('[tableflow] staff account store unreadable; reseeding.', error);
    }
    const seeded = ensureDemoAdminAccount(seedAccounts()).accounts;
    await fs.mkdir(path.dirname(ACCOUNTS_PATH), { recursive: true });
    await fs.writeFile(ACCOUNTS_PATH, JSON.stringify(seeded, null, 2), 'utf8');
    return seeded;
  }
}

export async function findAccountByUsername(username: string): Promise<StaffAccount | null> {
  const accounts = await serialize(readAll);
  return accounts.find((account) => account.username === normalizeUsername(username)) ?? null;
}

export async function findAccountById(id: string): Promise<StaffAccount | null> {
  const accounts = await serialize(readAll);
  return accounts.find((account) => account.id === id) ?? null;
}

/** Verifies a password against the stored hash. A disabled account never authenticates. */
export async function authenticate(username: unknown, password: unknown): Promise<StaffAccount | null> {
  const account = await findAccountByUsername(normalizeUsername(username));
  if (!account) {
    // Perform a hash verification anyway so an unknown username and a wrong
    // password take comparable time.
    verifyPassword(typeof password === 'string' ? password : '', hashPassword('unknown-account'));
    return null;
  }
  if (account.accountStatus !== 'active') return null;
  if (typeof password !== 'string' || password.length === 0) return null;
  return verifyPassword(password, account.passwordHash) ? account : null;
}

export async function createStaffAccount({
  username,
  name,
  password,
  phone,
}: {
  username: string;
  name: string;
  password: string;
  phone?: string;
}): Promise<StaffAccount> {
  const normalized = normalizeUsername(username);
  const accounts = await serialize(readAll);
  const existing = accounts.find((a) => a.username === normalized);
  if (existing) {
    throw new DomainError('ACCOUNT_EXISTS', 'An account with that email already exists.', 409);
  }

  const now = new Date().toISOString();
  const newAccount: StaffAccount = {
    id: `staff_account_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    username: normalized,
    name: name.trim(),
    phone: phone?.trim() || undefined,
    role: 'owner',
    restaurantId: getConfiguredRestaurantId(process.env, DEMO_RESTAURANT_ID),
    accountStatus: 'active',
    passwordHash: hashPassword(password),
    createdAt: now,
  };

  accounts.push(newAccount);
  await fs.mkdir(path.dirname(ACCOUNTS_PATH), { recursive: true });
  await fs.writeFile(ACCOUNTS_PATH, JSON.stringify(accounts, null, 2), 'utf8');
  return newAccount;
}
