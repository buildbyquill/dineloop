'use client';

import { useEffect, useState } from 'react';

const GUEST_KEY = 'tf_guest_token';

/** Short opaque idempotency key for client-submitted orders and checkouts. */
export function newRequestId(prefix: string): string {
  const random =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}_${random}`.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 120);
}

function newToken() {
  return newRequestId('guest');
}

/**
 * Anonymous browser token for optional loyalty progress. It is not an account,
 * is never required to order, and can be cleared at any time by the guest.
 */
export function useGuestToken() {
  const [token, setToken] = useState('');

  useEffect(() => {
    try {
      const existing = window.localStorage.getItem(GUEST_KEY);
      if (existing && /^[A-Za-z0-9_-]{8,120}$/.test(existing)) {
        setToken(existing);
        return;
      }
      const generated = newToken();
      window.localStorage.setItem(GUEST_KEY, generated);
      setToken(generated);
    } catch {
      setToken(newToken());
    }
  }, []);

  return token;
}
