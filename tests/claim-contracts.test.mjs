import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

register('./ts-loader.mjs', import.meta.url);
const { claimCafe, claimRoutesAvailable, normalizePhone, verifyClaimCode } = await import('../lib/claim/service.ts');
const { hashClaimCode, readAccounts, readClaims } = await import('../lib/claim/store.ts');
const { validatePasswordStrength } = await import('../lib/auth/passwords.ts');
const { verifyPassword } = await import('../lib/auth/password.ts');

let dir;
let previousDir;
let previousAdapter;

const now = Date.now();
const VALID_CODE = 'CAFE-AB12-CD34-EF56';
const EXPIRED_CODE = 'CAFE-EXPIRED-0001';
const USED_CODE = 'CAFE-USED-00000001';
const RESTAURANT_ID = 'rest_test_cafe';

function writeClaims(doneForYou = true) {
  writeFileSync(
    path.join(dir, 'cafe-claims.json'),
    JSON.stringify(
      [
        {
          codeHash: hashClaimCode(VALID_CODE),
          restaurantId: RESTAURANT_ID,
          doneForYou,
          expiresAt: new Date(now + 60 * 60_000).toISOString(),
          usedAt: null,
          createdAt: new Date(now - 60_000).toISOString(),
        },
        {
          codeHash: hashClaimCode(EXPIRED_CODE),
          restaurantId: RESTAURANT_ID,
          expiresAt: new Date(now - 60_000).toISOString(),
          usedAt: null,
          createdAt: new Date(now - 120_000).toISOString(),
        },
        {
          codeHash: hashClaimCode(USED_CODE),
          restaurantId: RESTAURANT_ID,
          expiresAt: new Date(now + 60 * 60_000).toISOString(),
          usedAt: new Date(now - 60_000).toISOString(),
          createdAt: new Date(now - 120_000).toISOString(),
        },
      ],
      null,
      2,
    ),
  );
}

before(() => {
  previousDir = process.env.TF_CLAIM_STORE_DIR;
  previousAdapter = process.env.DATA_ADAPTER;
  dir = mkdtempSync(path.join(tmpdir(), 'dineloop-claims-'));
  process.env.TF_CLAIM_STORE_DIR = dir;
  process.env.DATA_ADAPTER = 'local';
});

after(() => {
  if (previousDir === undefined) delete process.env.TF_CLAIM_STORE_DIR;
  else process.env.TF_CLAIM_STORE_DIR = previousDir;
  if (previousAdapter === undefined) delete process.env.DATA_ADAPTER;
  else process.env.DATA_ADAPTER = previousAdapter;
  if (dir) rmSync(dir, { recursive: true, force: true });
});

beforeEach(() => {
  writeClaims();
  writeFileSync(path.join(dir, 'staff-accounts.json'), '[]');
});

test('claim code verifies once without consuming and returns a short-lived token', async () => {
  const first = await verifyClaimCode(VALID_CODE, '203.0.113.10');
  const second = await verifyClaimCode(VALID_CODE, '203.0.113.10');
  assert.ok(first.token);
  assert.ok(first.expiresAt);
  assert.equal(first.doneForYouAllowed, true);
  assert.equal(second.token.length > 20, true);
  const claims = await readClaims();
  assert.equal(claims.find((entry) => entry.codeHash === hashClaimCode(VALID_CODE)).usedAt, null);
});

test('a seeded owner account does not block the café claim flow', async () => {
  writeFileSync(
    path.join(dir, 'staff-accounts.json'),
    JSON.stringify([{ role: 'owner', accountStatus: 'active', username: 'owner' }]),
  );
  assert.equal(await claimRoutesAvailable(), true);
  assert.ok((await verifyClaimCode(VALID_CODE, '203.0.113.19')).token);
});

test('done-for-you account creation is rejected unless the provisioned claim allows it', async () => {
  writeClaims(false);
  const { token } = await verifyClaimCode(VALID_CODE, '203.0.113.15');
  await assert.rejects(
    claimCafe({
      token,
      name: 'Asha Rao',
      phone: '9876543210',
      email: 'asha@example.test',
      password: '',
      confirmPassword: '',
      doneForYou: true,
    }, '203.0.113.15'),
    (error) => error.code === 'FORBIDDEN' && error.status === 403,
  );
});

test('wrong, expired, and reused codes fail with the same plain-language error', async () => {
  for (const code of ['NOT-A-CODE', EXPIRED_CODE, USED_CODE]) {
    await assert.rejects(
      verifyClaimCode(code, '203.0.113.11'),
      (error) => {
        assert.equal(error.code, 'INVALID_CLAIM');
        assert.match(error.message, /That code didn’t work/);
        return true;
      },
    );
  }
});

test('claim verification is limited to five attempts per IP in ten minutes', async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await assert.rejects(verifyClaimCode('WRONG-CODE', '203.0.113.12'));
  }
  await assert.rejects(
    verifyClaimCode(VALID_CODE, '203.0.113.12'),
    (error) => {
      assert.equal(error.code, 'TOO_MANY_ATTEMPTS');
      assert.equal(error.status, 429);
      return true;
    },
  );
});

test('claim creates an owner account with phone, consumes the code, and closes the routes', async () => {
  const { token } = await verifyClaimCode(VALID_CODE, '203.0.113.20');
  const result = await claimCafe({
    token,
    name: 'Asha Rao',
    phone: '9876543210',
    email: 'asha@example.test',
    password: 'Tulip-Monsoon-72!',
    confirmPassword: 'Tulip-Monsoon-72!',
  }, '203.0.113.20');

  assert.equal(result.ok, true);
  assert.equal(result.mustChangePassword, false);
  assert.equal(result.temporaryPassword, undefined);
  assert.equal(result.redirectTo, '/setup');
  assert.equal(result.restaurantId, RESTAURANT_ID);

  const accounts = await readAccounts();
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].role, 'owner');
  assert.equal(accounts[0].claimOwner, true);
  assert.equal(accounts[0].phone, '+919876543210');
  assert.equal(accounts[0].mustChangePassword, false);
  assert.equal(verifyPassword('Tulip-Monsoon-72!', accounts[0].passwordHash), true);
  assert.ok(!JSON.stringify(accounts).includes('Tulip-Monsoon-72!'));

  const claims = await readClaims();
  assert.ok(claims.find((entry) => entry.codeHash === hashClaimCode(VALID_CODE)).usedAt);
  assert.equal(await claimRoutesAvailable(), false);
  await assert.rejects(
    verifyClaimCode(VALID_CODE, '203.0.113.21'),
    (error) => {
      assert.equal(error.status, 404);
      return true;
    },
  );
});

test('done-for-you generates a unique temporary password that must be changed', async () => {
  writeClaims();
  writeFileSync(path.join(dir, 'staff-accounts.json'), '[]');
  const { token } = await verifyClaimCode(VALID_CODE, '203.0.113.30');
  const result = await claimCafe({
    token,
    name: 'Meera Iyer',
    phone: '+44 7700 900123',
    email: 'meera@example.test',
    password: '',
    confirmPassword: '',
    doneForYou: true,
  }, '203.0.113.30');

  assert.equal(result.mustChangePassword, true);
  assert.equal(result.temporaryPassword.length, 14);
  assert.equal(validatePasswordStrength(result.temporaryPassword).valid, true);
  const accounts = await readAccounts();
  assert.equal(accounts[0].phone, '+447700900123');
  assert.equal(accounts[0].mustChangePassword, true);
  assert.equal(verifyPassword(result.temporaryPassword, accounts[0].passwordHash), true);
});

test('weak passwords and mismatched confirmation are rejected before a claim is consumed', async () => {
  writeClaims();
  writeFileSync(path.join(dir, 'staff-accounts.json'), '[]');
  const { token } = await verifyClaimCode(VALID_CODE, '203.0.113.40');
  await assert.rejects(
    claimCafe({
      token,
      name: 'Asha Rao',
      phone: '9876543210',
      email: 'asha@example.test',
      password: 'dineloop1234',
      confirmPassword: 'dineloop1234',
    }, '203.0.113.40'),
    (error) => {
      assert.equal(error.code, 'VALIDATION_ERROR');
      return true;
    },
  );
  await assert.rejects(
    claimCafe({
      token,
      name: 'Asha Rao',
      phone: '9876543210',
      email: 'asha@example.test',
      password: 'Tulip-Monsoon-72!',
      confirmPassword: 'Something-Else-72!',
    }, '203.0.113.40'),
  );
  const claims = await readClaims();
  assert.equal(claims.find((entry) => entry.codeHash === hashClaimCode(VALID_CODE)).usedAt, null);
});

test('phone numbers are stored in E.164 form', () => {
  assert.equal(normalizePhone('9876543210'), '+919876543210');
  assert.equal(normalizePhone('+44 7700 900123'), '+447700900123');
  assert.throws(() => normalizePhone('12345'));
});

test('claim API routes return 404 after an owner exists', () => {
  const verifySource = readFileSync(new URL('../app/api/claim/verify/route.ts', import.meta.url), 'utf8');
  const claimSource = readFileSync(new URL('../app/api/claim/route.ts', import.meta.url), 'utf8');
  for (const source of [verifySource, claimSource]) {
    assert.match(source, /claimRoutesAvailable\(\)/);
    assert.match(source, /claimClosedResponse\(\)/);
  }
  assert.match(readFileSync(new URL('../lib/claim/route-helpers.ts', import.meta.url), 'utf8'), /status: 404/);
});
