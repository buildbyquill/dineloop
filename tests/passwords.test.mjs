import test from 'node:test';
import assert from 'node:assert';
import { validatePasswordStrength, generateTemporaryPassword } from '../lib/auth/passwords.ts';

test('Password policy: requires at least 10 characters', () => {
  const res = validatePasswordStrength('Short1!');
  assert.strictEqual(res.valid, false);
});

test('Password policy: blocks common or dineloop passwords', () => {
  const res = validatePasswordStrength('dineloop1234');
  assert.strictEqual(res.valid, false);
  const res2 = validatePasswordStrength('password12345');
  assert.strictEqual(res2.valid, false);
});

test('Password policy: blocks names and email parts', () => {
  const res = validatePasswordStrength('SarahSecure123!', { email: 'sarah@cafe.com', name: 'Sarah Jenkins' });
  assert.strictEqual(res.valid, false);
});

test('Password policy: allows strong passwords', () => {
  const res = validatePasswordStrength('Correct-Horse-Battery-Staple-99');
  assert.strictEqual(res.valid, true);
});

test('Temporary password generator creates 14 character strong passwords', () => {
  const temp = generateTemporaryPassword();
  assert.strictEqual(temp.length, 14);
  const val = validatePasswordStrength(temp);
  assert.strictEqual(val.valid, true);
});
