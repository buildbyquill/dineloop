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
export default defineCloudflareConfig({});
