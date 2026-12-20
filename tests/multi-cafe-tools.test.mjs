import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseCafeConfig, readCredentials, readRegistry } from '../scripts/lib/cafe-config.mjs';

const SCRIPT = path.join(process.cwd(), 'scripts', 'new-cafe.mjs');
const BASE_ARGS = [
  '--slug', 'test-cafe',
  '--name', 'Test Café',
  '--type', 'cafe',
  '--domain', 'test-cafe.example.com',
  '--tables', '4',
  '--owner-email', 'owner@example.com',
];

function run(root, extra = []) {
  return spawnSync(process.execPath, [SCRIPT, ...BASE_ARGS, ...extra], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
      SUPABASE_AUTH_ANON_KEY: '',
    },
  });
}

function freshRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'dineloop-cafes-'));
}

test('new-cafe --dry-run writes nothing and never prints secrets', () => {
  const root = freshRoot();
  const result = run(root, ['--dry-run']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /DRY RUN/);
  assert.match(result.stdout, /remote actions you would run explicitly/i);
  assert.ok(!fs.existsSync(path.join(root, 'cafes')));
  assert.ok(!fs.existsSync(path.join(root, '.local')));
  assert.doesNotMatch(result.stdout, /session_secret\s+\S+/i);
});

test('new-cafe creates a private claim code and reuses it on repeat runs', () => {
  const root = freshRoot();
  const configFile = path.join(root, 'cafes', 'test-cafe.jsonc');
  const credFile = path.join(root, '.local', 'test-cafe-credentials.txt');

  const first = run(root);
  assert.equal(first.status, 0, first.stderr);
  assert.ok(fs.existsSync(configFile));
  assert.ok(fs.existsSync(credFile));

  const config = parseCafeConfig(fs.readFileSync(configFile, 'utf8'));
  assert.equal(config.name, 'dineloop-test-cafe');
  assert.equal(config.vars.SUPABASE_RESTAURANT_ID, 'rest_test_cafe');
  assert.equal(config.vars.PUBLIC_APP_URL, 'https://test-cafe.example.com');
  assert.deepEqual(config.routes, ['test-cafe.example.com/*']);
  assert.equal(config.vars.TF_DEMO_AUTH, 'off');

  const firstCreds = readCredentials(credFile);
  assert.match(firstCreds.claimCode, /^CAFE-[A-HJ-NP-Z2-9]{5}(?:-[A-HJ-NP-Z2-9]{5}){3}$/);
  assert.ok(firstCreds.sessionSecret.length >= 40);
  assert.equal(firstCreds.doneForYou, false);
  assert.ok(!first.stdout.includes(firstCreds.claimCode));
  assert.ok(!first.stdout.includes(firstCreds.sessionSecret));
  assert.match(fs.readFileSync(credFile, 'utf8'), new RegExp(`claim_code\\s+${firstCreds.claimCode}`));

  const firstConfigText = fs.readFileSync(configFile, 'utf8');
  const firstCredText = fs.readFileSync(credFile, 'utf8');
  const second = run(root);
  assert.equal(second.status, 0, second.stderr);
  assert.equal(fs.readFileSync(configFile, 'utf8'), firstConfigText, 'config must be stable on re-run');
  assert.equal(fs.readFileSync(credFile, 'utf8'), firstCredText, 'credentials must be reused on re-run');

  const registry = readRegistry(root);
  assert.equal(registry.cafes.filter((cafe) => cafe.slug === 'test-cafe').length, 1);
  assert.equal(JSON.stringify(registry).includes(firstCreds.claimCode), false);
  assert.equal(JSON.stringify(registry).includes(firstCreds.sessionSecret), false);
  assert.equal(firstCreds.accounts.owner, undefined);
});

test('new-cafe supports the done-for-you claim mode without printing the code', () => {
  const root = freshRoot();
  const result = run(root, ['--done-for-you']);
  assert.equal(result.status, 0, result.stderr);
  const credentials = readCredentials(path.join(root, '.local', 'test-cafe-credentials.txt'));
  assert.equal(credentials.doneForYou, true);
  assert.ok(!result.stdout.includes(credentials.claimCode));
});

test('new-cafe validates business type and does not invent a remote action', () => {
  const root = freshRoot();
  const result = run(root, ['--type', 'gym']);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /--type must be one of/);
  assert.ok(!fs.existsSync(path.join(root, 'cafes')));
});
