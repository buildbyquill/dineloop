// Common weak passwords to block
const COMMON_PASSWORDS = new Set([
  'password',
  'password123',
  'password12345',
  'dineloop',
  'dineloop1234',
  '1234567890',
  'qwertyuiop',
  'admin123',
  'welcome123',
  'letmein123',
]);

export interface PasswordValidationResult {
  valid: boolean;
  error?: string;
}

export function validatePasswordStrength(
  password: unknown,
  context?: { email?: string; name?: string }
): PasswordValidationResult {
  if (typeof password !== 'string') {
    return { valid: false, error: 'Password must be a string.' };
  }

  if (password.length < 10) {
    return { valid: false, error: 'Password must be at least 10 characters long.' };
  }

  const lower = password.toLowerCase();

  if (COMMON_PASSWORDS.has(lower) || lower.includes('dineloop')) {
    return { valid: false, error: 'This password is too common or contains prohibited words.' };
  }

  if (context?.email) {
    const emailPrefix = context.email.split('@')[0].toLowerCase();
    if (emailPrefix.length > 2 && lower.includes(emailPrefix)) {
      return { valid: false, error: 'Password must not contain parts of your email address.' };
    }
  }

  if (context?.name) {
    const nameParts = context.name.toLowerCase().split(/\s+/);
    for (const part of nameParts) {
      if (part.length > 2 && lower.includes(part)) {
        return { valid: false, error: 'Password must not contain parts of your name.' };
      }
    }
  }

  return { valid: true };
}

export function generateTemporaryPassword(context?: { email?: string; name?: string }): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
  const maxByte = Math.floor(256 / chars.length) * chars.length;
  while (true) {
    let pass = '';
    while (pass.length < 14) {
      const byte = new Uint8Array(1);
      globalThis.crypto.getRandomValues(byte);
      if (byte[0] < maxByte) pass += chars[byte[0] % chars.length];
    }
    if (validatePasswordStrength(pass, context).valid) return pass;
  }
}
