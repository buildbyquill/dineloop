export const SESSION_COOKIE = 'tf_session';
export const DEVELOPMENT_SESSION_SECRET = 'tableflow-development-session-secret-do-not-use-in-production';

interface MiddlewareSessionPayload {
  v: 1;
  sid: string;
  staffId: string;
  exp: number;
}

function decodeBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  const decoded = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    decoded[index] = binary.charCodeAt(index);
  }
  return decoded;
}

export async function verifyMiddlewareSessionToken(token: string, secret: string): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1] || secret.length < 16) return false;

  try {
    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0]))) as MiddlewareSessionPayload;
    if (
      payload?.v !== 1 ||
      typeof payload.sid !== 'string' ||
      typeof payload.staffId !== 'string' ||
      typeof payload.exp !== 'number' ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return false;
    }

    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    return crypto.subtle.verify('HMAC', key, decodeBase64Url(parts[1]), new TextEncoder().encode(parts[0]));
  } catch {
    return false;
  }
}
