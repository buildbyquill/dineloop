import { defineCloudflareConfig } from '@opennextjs/cloudflare';

/**
 * DineLoop is a fully dynamic, cookie-session application: every data route is
 * `force-dynamic` and the browser polls `/api/state`. It does not use ISR,
 * `revalidatePath`/`revalidateTag`, or the Next data cache, so no R2 bucket,
 * Durable Object queue, or D1 tag-cache binding is required.
 *
 * If caching is introduced later, add the matching R2/DO/D1 bindings in
 * `wrangler.jsonc` and the cache overrides here. See the OpenNext Cloudflare
 * caching guide.
 */
const cloudflareConfig = defineCloudflareConfig({});

const config = {
  ...cloudflareConfig,
  // `npm run build` runs the OpenNext build so Cloudflare Workers Builds works
  // with its auto-detected commands. Point OpenNext at the plain Next.js build
  // to avoid calling `npm run build` recursively. `defineCloudflareConfig`
  // drops unknown top-level keys, so this must be spread onto its result.
  buildCommand: 'npm run build:next',
};

export default config;
