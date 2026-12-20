import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./ts-loader.mjs', import.meta.url);
const { defaultOpeningHours, gstinCheckCharacter, isValidGstin, isValidOpeningHours, slugifyCafeName } =
  await import('../lib/setup/venue.ts');
const { createSeedSnapshot } = await import('../lib/domain/seed.ts');
const { reduceMutation } = await import('../lib/domain/reducer.ts');

const profile = (overrides = {}) => ({
  name: 'Kaveri Café',
  slug: 'kaveri-cafe',
  tagline: 'Slow mornings, good coffee.',
  logoText: 'KAVERI',
  address: '14 Market Road',
  city: 'Bengaluru',
  pin: '560001',
  phone: '+91 98765 43210',
  email: 'hello@example.test',
  gstin: '27AAPFU0939F1ZV',
  description: 'Coffee and fresh bakes.',
  instagram: 'kavericafe',
  fssai: '12345678901234',
  hours: defaultOpeningHours(),
  ...overrides,
});

test('GSTIN validation checks both the 15-character format and checksum', () => {
  assert.equal(isValidGstin('27AAPFU0939F1ZV'), true);
  assert.equal(gstinCheckCharacter('27AAPFU0939F1Z'), 'V');
  assert.equal(isValidGstin('27AAPFU0939F1ZA'), false);
  assert.equal(isValidGstin('27AAPFU0939F1Z'), false);
});

test('opening hours require all seven valid days and a valid open/close range', () => {
  const hours = defaultOpeningHours();
  assert.equal(isValidOpeningHours(hours), true);
  assert.equal(isValidOpeningHours({ ...hours, sunday: { open: '25:00', close: '18:00', closed: false } }), false);
  assert.equal(isValidOpeningHours({ ...hours, monday: { open: '09:00', close: '09:00', closed: false } }), false);
});

test('setup profile saves venue data without marking the café live', () => {
  const updated = reduceMutation(createSeedSnapshot(), {
    type: 'UPDATE_RESTAURANT_PROFILE',
    role: 'owner',
    setupDraft: true,
    profile: profile(),
  });
  assert.equal(updated.restaurant.city, 'Bengaluru');
  assert.equal(updated.restaurant.pin, '560001');
  assert.equal(updated.restaurant.hours.monday.open, '09:00');
  assert.equal(updated.restaurant.setupCompleted, false);
});

test('profile mutation rejects a GSTIN with a bad checksum', () => {
  assert.throws(
    () => reduceMutation(createSeedSnapshot(), {
      type: 'UPDATE_RESTAURANT_PROFILE',
      role: 'owner',
      setupDraft: true,
      profile: profile({ gstin: '27AAPFU0939F1ZA' }),
    }),
    (error) => error.code === 'VALIDATION_ERROR' && /checksum/.test(error.message),
  );
});

test('café slugs normalize accents and punctuation into readable URLs', () => {
  assert.equal(slugifyCafeName('Café & Crème'), 'cafe-creme');
});
