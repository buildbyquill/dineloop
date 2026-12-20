import { NextResponse } from 'next/server';
import { requireStaff } from '@/lib/auth';
import { getAdapter, getDataRestaurantId } from '@/lib/data';
import { resolveDataAdapterConfiguration } from '@/lib/data/configuration';
import { DomainError } from '@/lib/domain/rules';
import { errorResponse } from '@/lib/server/respond';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    await requireStaff(request, ['owner', 'manager']);
    const slug = new URL(request.url).searchParams.get('slug')?.trim().toLowerCase() ?? '';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 60) {
      throw new DomainError('VALIDATION_ERROR', 'Use lowercase letters, numbers and single hyphens.', 400);
    }

    const adapter = await getAdapter();
    const snapshot = await adapter.getSnapshot();
    if (slug === snapshot.restaurant.slug) {
      return NextResponse.json({ available: true }, { headers: { 'Cache-Control': 'no-store' } });
    }

    if (adapter.name === 'supabase') {
      const config = resolveDataAdapterConfiguration(process.env, getDataRestaurantId());
      if (config.mode !== 'supabase') {
        throw new DomainError('SLUG_CHECK_FAILED', 'Could not check the café address right now.', 503);
      }
      const { createClient } = await import('@supabase/supabase-js');
      const client = createClient(config.url, config.serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { data, error } = await client
        .from('restaurants')
        .select('id')
        .eq('slug', slug)
        .neq('id', config.restaurantId)
        .limit(1)
        .maybeSingle();
      if (error) {
        throw new DomainError('SLUG_CHECK_FAILED', 'Could not check the café address right now.', 503);
      }
      return NextResponse.json({ available: !data }, { headers: { 'Cache-Control': 'no-store' } });
    }

    return NextResponse.json({ available: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  }
}
