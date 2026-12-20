import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { generateTemporaryPassword, validatePasswordStrength } from '../auth/passwords';
import { hashPassword } from '../auth/password';
import { normalizeUsername } from '../auth/username';
import { resolveDataAdapterConfiguration } from '../data/configuration';
import { DomainError } from '../domain/rules';
import {
  hashClaimCode,
  hasClaimedOwner as hasLocalClaimedOwner,
  readAccounts,
  readClaims,
  withClaimLock,
  writeAccounts,
  writeClaims,
  type ClaimOwnerAccount,
} from './store';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const TOKEN_TTL_MS = 10 * 60 * 1000;
const INVALID_CODE_MESSAGE = 'That code didn’t work. Check it or ask your Syntex Flow contact.';
const DEFAULT_RESTAURANT_ID = 'rest_olive_kitchen';

/** Process-local signing key: a verified code cannot be replayed across restarts. */
const tokenSecret = randomBytes(32).toString('hex');
const attempts = new Map<string, { count: number; resetAt: number }>();

export interface ClaimResult {
  ok: true;
  staffId: string;
  restaurantId: string;
  redirectTo: string;
  email: string;
  name: string;
  mustChangePassword: boolean;
  temporaryPassword?: string;
}

function clientIp(ip: string): string {
  return ip.trim() || 'local';
}

function assertAttemptAllowed(ip: string): void {
  const key = clientIp(ip);
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) return;
  if (entry.count >= MAX_ATTEMPTS) {
    throw new DomainError('TOO_MANY_ATTEMPTS', 'Too many code attempts. Try again in a few minutes.', 429);
  }
}

function recordFailure(ip: string): void {
  const key = clientIp(ip);
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.count += 1;
}

function signToken(codeHash: string, expiresAt: number): string {
  const payload = Buffer.from(`${codeHash}:${expiresAt}`).toString('base64url');
  const signature = createHmac('sha256', tokenSecret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function readToken(token: string): { codeHash: string; expiresAt: number } {
  const [payload, signature] = token.split('.');
  if (!payload || !signature) throw new DomainError('INVALID_CLAIM', INVALID_CODE_MESSAGE, 400);
  const expected = createHmac('sha256', tokenSecret).update(payload).digest('base64url');
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
    throw new DomainError('INVALID_CLAIM', INVALID_CODE_MESSAGE, 400);
  }
  const [codeHash, expiry] = Buffer.from(payload, 'base64url').toString('utf8').split(':');
  const expiresAt = Number(expiry);
  if (!codeHash || !Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    throw new DomainError('EXPIRED_CLAIM', INVALID_CODE_MESSAGE, 400);
  }
  return { codeHash, expiresAt };
}

export function normalizePhone(value: unknown): string {
  const raw = typeof value === 'string' ? value.trim().replace(/[\s()-]/g, '') : '';
  if (/^\+[1-9]\d{6,14}$/.test(raw)) return raw;
  if (/^[6-9]\d{9}$/.test(raw)) return `+91${raw}`;
  throw new DomainError('VALIDATION_ERROR', 'Enter a valid mobile number with country code.', 400);
}

function validateEmail(value: unknown): string {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    throw new DomainError('VALIDATION_ERROR', 'Enter a valid email address.', 400);
  }
  return email;
}

function validateName(value: unknown): string {
  const name = typeof value === 'string' ? value.trim() : '';
  if (name.length < 2 || name.length > 60) {
    throw new DomainError('VALIDATION_ERROR', 'Enter your name (2 to 60 characters).', 400);
  }
  return name;
}

async function supabaseClient() {
  const config = resolveDataAdapterConfiguration(process.env, DEFAULT_RESTAURANT_ID);
  if (config.mode !== 'supabase') return null;
  const { createClient } = await import('@supabase/supabase-js');
  return createClient(config.url, config.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function hasClaimedOwner(): Promise<boolean> {
  const client = await supabaseClient();
  if (!client) return hasLocalClaimedOwner();
  const config = resolveDataAdapterConfiguration(process.env, DEFAULT_RESTAURANT_ID);
  if (config.mode !== 'supabase') return false;
  const { data, error } = await client
    .from('staff')
    .select('auth_user_id')
    .eq('restaurant_id', config.restaurantId)
    .eq('role', 'owner')
    .not('auth_user_id', 'is', null)
    .limit(1)
    .maybeSingle();
  if (error) {
    throw new DomainError('CLAIM_LOOKUP_FAILED', 'Could not verify café claim status.', 503);
  }
  return Boolean(data?.auth_user_id);
}

async function findUsableClaim(codeHash: string) {
  const client = await supabaseClient();
  if (client) {
    const config = resolveDataAdapterConfiguration(process.env, DEFAULT_RESTAURANT_ID);
    if (config.mode !== 'supabase') return null;
    const now = new Date().toISOString();
    const { data, error } = await client
      .from('cafe_claims')
      .select('code_hash, restaurant_id, expires_at, used_at, created_at, done_for_you')
      .eq('code_hash', codeHash)
      .eq('restaurant_id', config.restaurantId)
      .is('used_at', null)
      .gt('expires_at', now)
      .maybeSingle();
    if (error) {
      throw new DomainError('CLAIM_LOOKUP_FAILED', 'Could not verify that claim code.', 503);
    }
    if (!data) return null;
    return {
      codeHash: data.code_hash,
      restaurantId: data.restaurant_id,
      expiresAt: data.expires_at,
      usedAt: data.used_at,
      createdAt: data.created_at,
      doneForYou: data.done_for_you === true,
    };
  }
  return readClaims().then((claims) => {
    const claim = claims.find((entry) => entry.codeHash === codeHash);
    if (!claim || claim.usedAt || Date.parse(claim.expiresAt) <= Date.now()) return null;
    return claim;
  });
}

/** Screen A: confirm a code without consuming it. Returns a short-lived token for screen B. */
export async function verifyClaimCode(
  code: unknown,
  ip: string,
): Promise<{ token: string; expiresAt: string; doneForYouAllowed: boolean }> {
  if (!(await hasClaimedOwner())) {
    assertAttemptAllowed(ip);
    const claim = await findUsableClaim(hashClaimCode(typeof code === 'string' ? code : ''));
    if (!claim) {
      recordFailure(ip);
      throw new DomainError('INVALID_CLAIM', INVALID_CODE_MESSAGE, 400);
    }
    const expiresAt = Math.min(Date.parse(claim.expiresAt), Date.now() + TOKEN_TTL_MS);
    return {
      token: signToken(claim.codeHash, expiresAt),
      expiresAt: new Date(expiresAt).toISOString(),
      doneForYouAllowed: claim.doneForYou === true,
    };
  }
  throw new DomainError('CLAIM_CLOSED', 'This café has already been claimed.', 404);
}

export interface ClaimAccountInput {
  token: unknown;
  name: unknown;
  phone: unknown;
  email: unknown;
  password: unknown;
  confirmPassword: unknown;
  doneForYou?: unknown;
}

/** Screen B: create the owner account, consume the claim, and disable claim routes. */
export async function claimCafe(input: ClaimAccountInput, ip: string): Promise<ClaimResult> {
  if (await hasClaimedOwner()) {
    throw new DomainError('CLAIM_CLOSED', 'This café has already been claimed.', 404);
  }
  assertAttemptAllowed(ip);

  const { codeHash } = readToken(typeof input.token === 'string' ? input.token : '');
  const claim = await findUsableClaim(codeHash);
  if (!claim) {
    recordFailure(ip);
    throw new DomainError('INVALID_CLAIM', INVALID_CODE_MESSAGE, 400);
  }

  const name = validateName(input.name);
  const phone = normalizePhone(input.phone);
  const email = validateEmail(input.email);
  const doneForYou = input.doneForYou === true || input.doneForYou === 'true';
  if (doneForYou && !claim.doneForYou) {
    throw new DomainError('FORBIDDEN', 'This claim code does not allow done-for-you setup.', 403);
  }
  const temporaryPassword = doneForYou ? generateTemporaryPassword({ email, name }) : undefined;
  const password = temporaryPassword ?? (typeof input.password === 'string' ? input.password : '');
  if (!doneForYou && input.confirmPassword !== password) {
    throw new DomainError('VALIDATION_ERROR', 'Passwords do not match.', 400);
  }
  const policy = validatePasswordStrength(password, { email, name });
  if (!policy.valid) {
    throw new DomainError('VALIDATION_ERROR', policy.error ?? 'Choose a stronger password.', 400);
  }
  const mustChangePassword = doneForYou;

  return withClaimLock(async () => {
    if (await hasClaimedOwner()) {
      throw new DomainError('CLAIM_CLOSED', 'This café has already been claimed.', 404);
    }
    const current = await findUsableClaim(codeHash);
    if (!current) {
      recordFailure(ip);
      throw new DomainError('INVALID_CLAIM', INVALID_CODE_MESSAGE, 400);
    }

    const config = resolveDataAdapterConfiguration(process.env, DEFAULT_RESTAURANT_ID);
    let staffId: string;
    if (config.mode === 'supabase') {
      staffId = await createSupabaseOwner({
        email,
        name,
        phone,
        password,
        restaurantId: current.restaurantId,
        mustChangePassword,
        codeHash,
        serviceRoleKey: config.serviceRoleKey,
        url: config.url,
      });
    } else {
      staffId = await createLocalOwner({
        email,
        name,
        phone,
        passwordHash: hashPassword(password),
        restaurantId: current.restaurantId,
        mustChangePassword,
      });
      const claims = await readClaims();
      await writeClaims(
        claims.map((entry) => (entry.codeHash === codeHash && !entry.usedAt
          ? { ...entry, usedAt: new Date().toISOString() }
          : entry)),
      );
    }

    return {
      ok: true as const,
      staffId,
      restaurantId: current.restaurantId,
      redirectTo: '/setup',
      email,
      name,
      mustChangePassword,
      ...(temporaryPassword ? { temporaryPassword } : {}),
    };
  });
}

async function createLocalOwner(input: {
  email: string;
  name: string;
  phone: string;
  passwordHash: string;
  restaurantId: string;
  mustChangePassword: boolean;
}): Promise<string> {
  const username = normalizeUsername(input.email);
  const accounts = await readAccounts();
  if (accounts.some((account) => account.username === username)) {
    throw new DomainError('ACCOUNT_EXISTS', 'An account with that email already exists.', 409);
  }
  const account: ClaimOwnerAccount = {
    id: randomUUID(),
    username,
    name: input.name,
    role: 'owner',
    restaurantId: input.restaurantId,
    phone: input.phone,
    mustChangePassword: input.mustChangePassword,
    claimOwner: true,
    accountStatus: 'active',
    passwordHash: input.passwordHash,
    createdAt: new Date().toISOString(),
  };
  await writeAccounts([...accounts, account]);
  return account.id;
}

async function createSupabaseOwner(input: {
  email: string;
  name: string;
  phone: string;
  password: string;
  restaurantId: string;
  mustChangePassword: boolean;
  codeHash: string;
  url: string;
  serviceRoleKey: string;
}): Promise<string> {
  const { createClient } = await import('@supabase/supabase-js');
  const client = createClient(input.url, input.serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await client.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { name: input.name, phone: input.phone },
  });
  if (error || !data.user) {
    throw new DomainError('ACCOUNT_CREATE_FAILED', 'Could not create the account. Try again.', 500);
  }
  const now = new Date().toISOString();
  const staffError = await client.from('staff').insert({
    auth_user_id: data.user.id,
    name: input.name,
    role: 'owner',
    restaurant_id: input.restaurantId,
    phone: input.phone,
    must_change_password: input.mustChangePassword,
    account_status: 'active',
  });
  if (staffError.error) {
    throw new DomainError('ACCOUNT_CREATE_FAILED', 'Could not save the owner record. Try again.', 500);
  }
  const consume = await client
    .from('cafe_claims')
    .update({ used_at: now })
    .eq('code_hash', input.codeHash)
    .is('used_at', null)
    .gt('expires_at', now)
    .select('id')
    .maybeSingle();
  if (consume.error || !consume.data) {
    throw new DomainError('CLAIM_CONSUME_FAILED', 'Could not finish the claim. Try again.', 500);
  }
  return data.user.id;
}

export async function claimRoutesAvailable(): Promise<boolean> {
  return !(await hasClaimedOwner());
}
