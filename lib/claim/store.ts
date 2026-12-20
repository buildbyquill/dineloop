import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';

/** Server-only file store used by the local adapter. Supabase uses the same shapes in SQL. */
export interface ClaimRecord {
  codeHash: string;
  restaurantId: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
  doneForYou?: boolean;
}

export interface ClaimOwnerAccount {
  id: string;
  username: string;
  name: string;
  role: 'owner';
  restaurantId: string;
  phone: string;
  mustChangePassword: boolean;
  claimOwner: boolean;
  accountStatus: 'active';
  passwordHash: string;
  createdAt: string;
}

function directory(): string {
  return process.env.TF_CLAIM_STORE_DIR?.trim() || path.join(process.cwd(), 'data');
}

function claimsFile(): string {
  return path.join(directory(), 'cafe-claims.json');
}

function accountsFile(): string {
  return path.join(directory(), 'staff-accounts.json');
}

async function readJson<T>(file: string): Promise<T[]> {
  try {
    const parsed = JSON.parse(await fs.readFile(file, 'utf8')) as T[];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

async function writeJson<T>(file: string, value: T[]): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(temp, JSON.stringify(value, null, 2), 'utf8');
  await fs.rename(temp, file);
}

export function hashClaimCode(code: string): string {
  const normalized = code.trim().toUpperCase().replace(/[\s-]/g, '');
  const pepper = process.env.CLAIM_CODE_PEPPER?.trim() ?? '';
  return createHash('sha256').update(`${pepper}:${normalized}`).digest('hex');
}

export function readClaims(): Promise<ClaimRecord[]> {
  return readJson<ClaimRecord>(claimsFile());
}

export function writeClaims(claims: ClaimRecord[]): Promise<void> {
  return writeJson(claimsFile(), claims);
}

export function readAccounts(): Promise<ClaimOwnerAccount[]> {
  return readJson<ClaimOwnerAccount>(accountsFile());
}

export function writeAccounts(accounts: ClaimOwnerAccount[]): Promise<void> {
  return writeJson(accountsFile(), accounts);
}

export async function hasClaimedOwner(): Promise<boolean> {
  const accounts = await readAccounts();
  return accounts.some(
    (account) => account.role === 'owner' && account.accountStatus === 'active' && account.claimOwner === true,
  );
}

let queue: Promise<unknown> = Promise.resolve();

/** Serialises claim reads/writes so a code cannot be consumed twice in one process. */
export function withClaimLock<T>(work: () => Promise<T>): Promise<T> {
  const run = queue.then(work, work);
  queue = run.catch(() => undefined);
  return run;
}
