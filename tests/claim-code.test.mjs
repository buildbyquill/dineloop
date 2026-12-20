import test from 'node:test';
import assert from 'node:assert/strict';
import { generateClaimCode, hashClaimCode } from '../scripts/lib/claim-code.mjs';

test('claim codes use a readable format and can be hashed consistently', () => {
  const code = generateClaimCode();
  assert.match(code, /^CAFE-[A-HJ-NP-Z2-9]{5}(?:-[A-HJ-NP-Z2-9]{5}){3}$/);
  assert.equal(hashClaimCode(code), hashClaimCode(code.toLowerCase().replaceAll('-', ' ')));
  assert.equal(hashClaimCode(code).length, 64);
  assert.notEqual(hashClaimCode(code, 'first'), hashClaimCode(code, 'second'));
});
