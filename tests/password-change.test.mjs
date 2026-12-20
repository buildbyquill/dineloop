import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

register('./ts-loader.mjs', import.meta.url);

const {
  PASSWORD_CHANGE_API,
  PASSWORD_CHANGE_PAGE,
  LOGOUT_API,
  passwordChangeRequired,
  passwordChangeRedirect,
  assertApiAllowed,
  middlewareDecision,
} = await import('../lib/auth/password-enforcement.ts');
const {
  validatePasswordChange,
  changeStaffPassword,
  defaultPasswordChangeStore,
} = await import('../lib/auth/password-change.ts');
const { hashPassword, verifyPassword } = await import('../lib/auth/password.ts');
const { createSessionToken } = await import('../lib/auth/session.ts');
const { decodeMiddlewareSessionToken, DEVELOPMENT_SESSION_SECRET } = await import('../lib/auth/session-token.ts');
const { resolvePostLoginRedirect } = await import('../lib/auth/redirect.ts');

let dir;
const previous = {};

function fakeIssue(principal) {
  const now = Math.floor(Date.now() / 1000);
  return Promise.resolve({
    token: createSessionToken({
      v: 1,
      sid: 'sid-test',
      staffId: principal.id,
      iat: now,
      exp: now + 600,
      mustChangePassword: principal.mustChangePassword,
    }),
  });
}

function writeOwner(overrides = {}) {
  const owner = {
    id: 'staff_owner_1',
    username: 'asha@example.test',
    name: 'Asha Rao',
    role: 'owner',
    restaurantId: 'rest_olive_kitchen',
    phone: '+919876543210',
    mustChangePassword: true,
    accountStatus: 'active',
    passwordHash: hashPassword('Temporary-Pass-72!'),
    createdAt: new Date().toISOString(),
    ...overrides,
  };
  writeFileSync(path.join(dir, 'staff-accounts.json'), JSON.stringify([owner], null, 2));
  return owner;
}

before(() => {
  for (const key of ['TF_CLAIM_STORE_DIR', 'TF_SESSION_STORE_DIR', 'DATA_ADAPTER', 'SESSION_SECRET']) {
    previous[key] = process.env[key];
  }
  dir = mkdtempSync(path.join(tmpdir(), 'dineloop-password-'));
  process.env.TF_CLAIM_STORE_DIR = dir;
  process.env.TF_SESSION_STORE_DIR = dir;
  process.env.DATA_ADAPTER = 'local';
  delete process.env.SESSION_SECRET;
});

after(() => {
  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  if (dir) rmSync(dir, { recursive: true, force: true });
});

test('password change validates match and the same policy as claim', () => {
  const context = { email: 'asha@example.test', name: 'Asha Rao' };
  assert.throws(() => validatePasswordChange({ newPassword: '', confirmPassword: '' }, context));
  assert.throws(() => validatePasswordChange({ newPassword: 'Monsoon-Garden-72!', confirmPassword: 'other' }, context));
  for (const weak of ['dineloop1234', 'password12345', 'AshaMonsoon72!', 'asha-example-test']) {
    assert.throws(
      () => validatePasswordChange({ newPassword: weak, confirmPassword: weak }, context),
      (error) => error.code === 'VALIDATION_ERROR',
    );
  }
  assert.equal(
    validatePasswordChange({ newPassword: 'Tulip-Monsoon-72!', confirmPassword: 'Tulip-Monsoon-72!' }, context),
    'Tulip-Monsoon-72!',
  );
});

test('temporary-password sessions only reach the change form, its API and logout', () => {
  const temp = { mustChangePassword: true };
  assert.equal(passwordChangeRequired(temp), true);
  assert.equal(passwordChangeRequired(null), false);
  assert.equal(passwordChangeRedirect('/admin', temp), PASSWORD_CHANGE_PAGE);
  assert.equal(passwordChangeRedirect(PASSWORD_CHANGE_PAGE, temp), null);
  assert.equal(passwordChangeRedirect('/admin', { mustChangePassword: false }), null);

  for (const allowed of [PASSWORD_CHANGE_API, LOGOUT_API, '/api/auth/session']) {
    assert.doesNotThrow(() => assertApiAllowed(allowed, temp));
    assert.deepEqual(middlewareDecision(temp, allowed), { kind: 'next' });
  }
  for (const blocked of ['/api/orders', '/api/mutations', '/api/session']) {
    assert.throws(
      () => assertApiAllowed(blocked, temp),
      (error) => error.code === 'PASSWORD_CHANGE_REQUIRED' && error.status === 403,
    );
    assert.deepEqual(middlewareDecision(temp, blocked), { kind: 'deny' });
  }
});

test('middleware routes pages and guest APIs correctly', () => {
  assert.deepEqual(middlewareDecision(null, '/api/health'), { kind: 'next' });
  assert.deepEqual(middlewareDecision(null, '/admin'), { kind: 'login' });
  assert.deepEqual(middlewareDecision({ mustChangePassword: false }, '/admin'), { kind: 'next' });
  assert.deepEqual(middlewareDecision({ mustChangePassword: true }, '/kitchen'), { kind: 'password-change' });
  assert.deepEqual(middlewareDecision({ mustChangePassword: true }, PASSWORD_CHANGE_PAGE), { kind: 'next' });
});

test('session tokens carry and verify the must-change flag', async () => {
  const tempToken = createSessionToken({
    v: 1,
    sid: 'sid-1',
    staffId: 'staff_owner_1',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 600,
    mustChangePassword: true,
  });
  const decoded = await decodeMiddlewareSessionToken(tempToken, DEVELOPMENT_SESSION_SECRET);
  assert.equal(decoded.mustChangePassword, true);
  assert.equal(
    (await decodeMiddlewareSessionToken(`${tempToken}tampered`, DEVELOPMENT_SESSION_SECRET)),
    null,
  );
});

test('changing the password clears the flag and issues a non-temporary session', async () => {
  writeOwner();
  const result = await changeStaffPassword(
    'staff_owner_1',
    { newPassword: 'Tulip-Monsoon-72!', confirmPassword: 'Tulip-Monsoon-72!' },
    { issue: fakeIssue },
  );

  const stored = JSON.parse(readFileSync(path.join(dir, 'staff-accounts.json'), 'utf8'))[0];
  assert.equal(stored.mustChangePassword, false);
  assert.equal(verifyPassword('Tulip-Monsoon-72!', stored.passwordHash), true);
  assert.equal(verifyPassword('Temporary-Pass-72!', stored.passwordHash), false);
  assert.ok(!JSON.stringify(stored).includes('Tulip-Monsoon-72!'));

  const decoded = await decodeMiddlewareSessionToken(result.token, DEVELOPMENT_SESSION_SECRET);
  assert.equal(decoded.mustChangePassword, false);
  assert.equal(decoded.staffId, 'staff_owner_1');
  assert.deepEqual(middlewareDecision(decoded, '/api/mutations'), { kind: 'next' });
});

test('password change rejects unknown, disabled accounts and weak replacements without writing', async () => {
  writeOwner();
  const store = defaultPasswordChangeStore();
  await assert.rejects(changeStaffPassword('missing', { newPassword: 'Tulip-Monsoon-72!' }, { store }));
  writeOwner({ accountStatus: 'disabled' });
  await assert.rejects(changeStaffPassword('staff_owner_1', { newPassword: 'Tulip-Monsoon-72!' }, { store }));
  writeOwner({ mustChangePassword: true });
  await assert.rejects(
    changeStaffPassword('staff_owner_1', { newPassword: 'dineloop1234', confirmPassword: 'dineloop1234' }, { store }),
    (error) => error.code === 'VALIDATION_ERROR',
  );
  const stored = JSON.parse(readFileSync(path.join(dir, 'staff-accounts.json'), 'utf8'))[0];
  assert.equal(stored.mustChangePassword, true);
  assert.equal(verifyPassword('Temporary-Pass-72!', stored.passwordHash), true);
});

test('login and password-change redirects send temporary sessions to the change form', () => {
  assert.equal(
    resolvePostLoginRedirect({ role: 'owner', setupCompleted: false, next: '/admin', mustChangePassword: true }),
    PASSWORD_CHANGE_PAGE,
  );
  assert.equal(
    resolvePostLoginRedirect({ role: 'kitchen', setupCompleted: true, next: '/kitchen', mustChangePassword: false }),
    '/kitchen',
  );
});

test('middleware covers account and API routes for server-side enforcement', () => {
  const source = readFileSync(new URL('../middleware.ts', import.meta.url), 'utf8');
  assert.match(source, /\/account\/:path\*/);
  assert.match(source, /\/api\/:path\*/);
  assert.match(source, /middlewareDecision\(payload, pathname\)/);
});
