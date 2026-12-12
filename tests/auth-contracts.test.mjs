import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { isDemoAuthenticationAllowed } from '../lib/auth/demo-mode.ts';
import { consumeSharedLoginAttempt } from '../lib/auth/shared-rate-limit.ts';
import { verifyMiddlewareSessionToken } from '../lib/auth/session-token.ts';

function signPayload(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${signature}`;
}

test('middleware session verification rejects missing, tampered, and expired tokens', async () => {
  const secret = 'middleware-test-secret-at-least-16';
  const payload = {
    v: 1,
    sid: 'session-id',
    staffId: 'staff-id',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 60,
  };
  const valid = signPayload(payload, secret);
  assert.equal(await verifyMiddlewareSessionToken(valid, secret), true);
  assert.equal(await verifyMiddlewareSessionToken('', secret), false);
  assert.equal(await verifyMiddlewareSessionToken(`${valid.split('.')[0]}.tampered`, secret), false);
  assert.equal(
    await verifyMiddlewareSessionToken(
      signPayload({ ...payload, exp: Math.floor(Date.now() / 1000) - 1 }, secret),
      secret,
    ),
    false,
  );
});

test('demo authentication is impossible in production and with Supabase', () => {
  assert.equal(isDemoAuthenticationAllowed({ NODE_ENV: 'production', TF_DEMO_AUTH: 'on' }, 'local'), false);
  assert.equal(isDemoAuthenticationAllowed({ NODE_ENV: 'development', TF_DEMO_AUTH: 'off' }, 'local'), false);
  assert.equal(isDemoAuthenticationAllowed({ NODE_ENV: 'development', TF_DEMO_AUTH: 'on' }, 'supabase'), false);
  assert.equal(isDemoAuthenticationAllowed({ NODE_ENV: 'development', TF_DEMO_AUTH: 'on' }, 'local'), true);
});

test('shared rate limiting allows ten attempts across instances and rejects later attempts', async () => {
  const attempts = new Map();
  let queue = Promise.resolve();
  const makeRpcClient = () => async (functionName, { p_key_hash }) => {
    assert.equal(functionName, 'consume_staff_login_attempt');
    const operation = queue.then(() => {
      const current = attempts.get(p_key_hash) ?? 0;
      if (current >= 10) return { data: false, error: null };
      attempts.set(p_key_hash, current + 1);
      return { data: true, error: null };
    });
    queue = operation.then(() => undefined);
    return operation;
  };

  const clients = [makeRpcClient(), makeRpcClient()];
  const results = await Promise.all(
    Array.from({ length: 14 }, (_, index) =>
      consumeSharedLoginAttempt(clients[index % clients.length], 'a'.repeat(64)),
    ),
  );
  assert.equal(results.filter(Boolean).length, 10);
  assert.equal(results.filter((allowed) => !allowed).length, 4);
  assert.equal(attempts.get('a'.repeat(64)), 10);
});

test('staff auth migration links owner-provisioned identities and restricts shared state', async () => {
  const sql = await readFile(
    new URL('../supabase/migrations/0008_staff_auth_sessions.sql', import.meta.url),
    'utf8',
  );
  assert.match(sql, /auth_user_id uuid references auth\.users\(id\)/i);
  assert.match(sql, /create table if not exists public\.staff_auth_sessions/i);
  assert.match(sql, /alter table public\.staff_auth_sessions force row level security/i);
  assert.match(sql, /revoke all on public\.staff_auth_sessions from public, anon, authenticated/i);
  assert.match(sql, /create table if not exists public\.staff_login_rate_limits/i);
  assert.match(sql, /on conflict \(key_hash\) do update/i);
  assert.match(sql, /window_start <= excluded\.window_start - interval '10 minutes'/i);
  assert.match(sql, /attempts < 10/i);
  assert.match(sql, /grant execute on function public\.consume_staff_login_attempt\(text\) to service_role/i);
  assert.doesNotMatch(sql, /insert into auth\.users|inviteUserByEmail|createUser/i);
});

test('staff cookies retain HTTP-only, SameSite=Lax and production Secure attributes', async () => {
  const sessionSource = await readFile(new URL('../lib/auth/session.ts', import.meta.url), 'utf8');
  assert.match(sessionSource, /HttpOnly; SameSite=Lax/);
  assert.match(sessionSource, /process\.env\.NODE_ENV === 'production' \? '; Secure' : ''/);
});
