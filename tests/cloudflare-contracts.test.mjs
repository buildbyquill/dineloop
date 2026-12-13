import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

function parseJsonc(source) {
  const withoutComments = source
    .split(/\r?\n/)
    .map((line) => (line.trimStart().startsWith('//') ? '' : line))
    .join('\n')
    .replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(withoutComments);
}

test('Wrangler configuration targets the OpenNext Worker with Node compatibility', async () => {
  const raw = await readFile(new URL('wrangler.jsonc', root), 'utf8');
  const config = parseJsonc(raw);

  assert.equal(config.main, '.open-next/worker.js');
  assert.equal(config.assets?.directory, '.open-next/assets');
  assert.equal(config.assets?.binding, 'ASSETS');
  assert.equal(config.keep_vars, true);
  assert.ok(config.compatibility_flags.includes('nodejs_compat'));
  assert.ok(config.compatibility_flags.includes('global_fetch_strictly_public'));
  assert.ok(
    config.compatibility_date >= '2024-09-23',
    'OpenNext requires compatibility date 2024-09-23 or later',
  );
  assert.equal(config.vars?.DATA_ADAPTER, 'supabase');
  assert.equal(config.vars?.TF_DEMO_AUTH, 'off');
});

test('Wrangler configuration never contains server secrets', async () => {
  const raw = await readFile(new URL('wrangler.jsonc', root), 'utf8');
  assert.doesNotMatch(raw, /SUPABASE_SERVICE_ROLE_KEY\s*:/);
  assert.doesNotMatch(raw, /SUPABASE_AUTH_ANON_KEY\s*:/);
  assert.doesNotMatch(raw, /SESSION_SECRET\s*:/);
  assert.doesNotMatch(raw, /RAZORPAY_KEY_SECRET\s*:/);
  assert.doesNotMatch(raw, /PAYMENT_SIMULATOR_SECRET\s*:/);
});

test('Cloudflare build and preview scripts are wired to the adapter', async () => {
  const packageJson = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  assert.match(packageJson.scripts.build, /opennextjs-cloudflare build/);
  assert.match(packageJson.scripts['build:next'], /next build/);
  assert.match(packageJson.scripts['cf:build'], /opennextjs-cloudflare build/);
  assert.match(packageJson.scripts.preview, /opennextjs-cloudflare build .* opennextjs-cloudflare preview/);
  assert.match(packageJson.scripts.deploy, /opennextjs-cloudflare build .* opennextjs-cloudflare deploy/);
  assert.match(packageJson.scripts['cf-typegen'], /wrangler types/);
  assert.ok(packageJson.devDependencies.wrangler);
  assert.ok(packageJson.dependencies['@opennextjs/cloudflare']);
});

test('no route opts into the unsupported Next edge runtime', async () => {
  const routes = [
    'app/api/state/route.ts',
    'app/api/mutations/route.ts',
    'app/api/auth/login/route.ts',
    'app/api/auth/logout/route.ts',
    'app/api/auth/session/route.ts',
  ];
  for (const route of routes) {
    const source = await readFile(new URL(route, root), 'utf8');
    assert.doesNotMatch(source, /export\s+const\s+runtime\s*=\s*['"]edge['"]/, route);
  }
});

test('file-backed adapters load lazily so the production Worker does not initialise node:fs', async () => {
  const dataFactory = await readFile(new URL('lib/data/index.ts', root), 'utf8');
  assert.doesNotMatch(dataFactory, /import\s+\{\s*LocalDemoAdapter\s*\}\s+from\s+['"]\.\/local-adapter['"]/);
  assert.match(dataFactory, /await import\(['"]\.\/local-adapter['"]\)/);

  const authFactory = await readFile(new URL('lib/auth/index.ts', root), 'utf8');
  assert.doesNotMatch(authFactory, /import\s+\{\s*findAccountById\s*\}\s+from\s+['"]\.\/accounts['"]/);
  assert.match(authFactory, /await import\(['"]\.\/accounts['"]\)/);

  const session = await readFile(new URL('lib/auth/session.ts', root), 'utf8');
  assert.doesNotMatch(session, /import\s+\{[^}]*createSessionRecord/);
  assert.match(session, /await import\(['"]\.\/session-store['"]\)/);
});

test('OpenNext config declares the Cloudflare adapter without unused cache bindings', async () => {
  const config = await readFile(new URL('open-next.config.ts', root), 'utf8');
  assert.match(config, /defineCloudflareConfig/);
  assert.match(config, /buildCommand:\s*['"]npm run build:next['"]/);
  assert.doesNotMatch(config, /r2-incremental-cache|do-queue|d1-next-tag-cache/);
});
