import type { DataAdapter } from './adapter';
import { SupabaseAdapter } from './supabase-adapter';
import { getConfiguredRestaurantId, resolveDataAdapterConfiguration } from './configuration';
import { DEMO_RESTAURANT_ID } from '@/lib/domain/seed';

let adapterPromise: Promise<DataAdapter> | null = null;

async function createAdapter(): Promise<DataAdapter> {
  const config = resolveDataAdapterConfiguration(process.env, DEMO_RESTAURANT_ID);
  if (config.mode === 'local') {
    // LocalDemoAdapter is Node/file-backed. Load it lazily so the Cloudflare
    // Worker production bundle never touches node:fs while Supabase is active.
    const { LocalDemoAdapter } = await import('./local-adapter');
    return new LocalDemoAdapter();
  }

  const adapter = new SupabaseAdapter(config.url, config.serviceRoleKey, config.restaurantId);
  await adapter.ping();
  console.info(`[tableflow] Supabase adapter connected for restaurant ${config.restaurantId}.`);
  return adapter;
}

export function getAdapter(): Promise<DataAdapter> {
  if (!adapterPromise) adapterPromise = createAdapter();
  return adapterPromise;
}

export function getDataRestaurantId(): string {
  return getConfiguredRestaurantId(process.env, DEMO_RESTAURANT_ID);
}
