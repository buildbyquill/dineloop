const QR_TOKEN_BYTES = 32;
const QR_TOKEN_LENGTH = 43;
const QR_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function createQrToken(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(QR_TOKEN_BYTES));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function matchesQrToken(expected: string, presented: unknown): boolean {
  const value = typeof presented === 'string' ? presented : '';
  let difference = expected.length ^ value.length;
  for (let index = 0; index < QR_TOKEN_LENGTH; index += 1) {
    difference |= (expected.charCodeAt(index) || 0) ^ (value.charCodeAt(index) || 0);
  }
  return (
    difference === 0 &&
    QR_TOKEN_PATTERN.test(expected) &&
    QR_TOKEN_PATTERN.test(value)
  );
}
