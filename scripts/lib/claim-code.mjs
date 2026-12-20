import { createHash, randomBytes } from 'node:crypto';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateClaimCode() {
  const bytes = randomBytes(20);
  let value = '';
  for (const byte of bytes) value += CODE_ALPHABET[byte % CODE_ALPHABET.length];
  return `CAFE-${value.slice(0, 5)}-${value.slice(5, 10)}-${value.slice(10, 15)}-${value.slice(15)}`;
}

export function hashClaimCode(code, pepper = '') {
  const normalized = String(code ?? '').trim().toUpperCase().replace(/[\s-]/g, '');
  return createHash('sha256').update(`${String(pepper).trim()}:${normalized}`).digest('hex');
}
