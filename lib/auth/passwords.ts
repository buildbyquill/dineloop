/**
 * Shared password policy for owners and staff.
 *
 * A password is never stored here. This module only validates and generates;
 * hashing stays in the account/adapter layer.
 */

const COMMON_PASSWORD_BASES = [
  'password',
  'passw0rd',
  'dineloop',
  '123456789',
  '1234567890',
  'qwertyuiop',
  'qwerty123',
  'admin123',
  'welcome123',
  'letmein123',
  'iloveyou',
  'abcdefgh',
] as const;

const TEMP_PASSWORD_LENGTH = 14;
const TEMP_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';

export interface PasswordValidationResult {
  valid: boolean;
  error?: string;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Very weak' | 'Weak' | 'Fair' | 'Good' | 'Strong';
}

function normalizedParts(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .toLowerCase()
    .split(/[^a-z0-9@._+-]+/)
    .filter((part) => part.length >= 3);
}

export function validatePasswordStrength(
  password: unknown,
  context?: { email?: string; name?: string },
): PasswordValidationResult {
  if (typeof password !== 'string' || password.length === 0) {
    return { valid: false, error: 'Enter a password.' };
  }
  if (password.length < 10) {
    return { valid: false, error: 'Use at least 10 characters.' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Use 128 characters or fewer.' };
  }

  const lower = password.toLowerCase();
  if (lower.includes('dineloop')) {
    return { valid: false, error: 'Do not use “dineloop” in your password.' };
  }
  if (COMMON_PASSWORD_BASES.some((base) => lower.includes(base))) {
    return { valid: false, error: 'That password is too common. Try something else.' };
  }

  const forbidden = [
    ...normalizedParts(context?.email),
    ...normalizedParts(context?.name),
  ];
  if (forbidden.some((part) => lower.includes(part))) {
    return { valid: false, error: 'Do not use your email or name in your password.' };
  }

  return { valid: true };
}

/** Cheap visual meter for the claim and team forms. Never used as the only check. */
export function getPasswordStrength(password: string): PasswordStrength {
  if (typeof password !== 'string' || password.length === 0) {
    return { score: 0, label: 'Very weak' };
  }
  let points = 0;
  if (password.length >= 10) points += 1;
  if (password.length >= 14) points += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) points += 1;
  const score = Math.min(4, points) as PasswordStrength['score'];
  const labels: PasswordStrength['label'][] = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
  return { score, label: labels[score] };
}

/**
 * Generates a unique temporary password for owner/staff provisioning.
 * Uses the browser/node global crypto source so this module can also be used
 * by a client component without pulling in a Node-only dependency.
 */
export function generateTemporaryPassword(length = TEMP_PASSWORD_LENGTH): string {
  const size = Number.isInteger(length) ? Math.max(14, Math.min(64, length)) : TEMP_PASSWORD_LENGTH;
  const cryptoSource = globalThis.crypto;
  if (!cryptoSource?.getRandomValues) {
    throw new Error('Secure random values are unavailable.');
  }

  for (let attempt = 0; attempt < 100; attempt += 1) {
    const bytes = new Uint32Array(size);
    cryptoSource.getRandomValues(bytes);
    let password = '';
    for (let index = 0; index < size; index += 1) {
      password += TEMP_ALPHABET[bytes[index] % TEMP_ALPHABET.length];
    }
    const hasLower = /[a-z]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasDigit = /\d/.test(password);
    const hasSymbol = /[^A-Za-z0-9]/.test(password);
    if (hasLower && hasUpper && hasDigit && hasSymbol && validatePasswordStrength(password).valid) {
      return password;
    }
  }
  throw new Error('Could not generate a temporary password.');
}
