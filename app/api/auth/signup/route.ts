import { NextResponse } from 'next/server';
import { issueStaffSession } from '@/lib/auth';
import { createSupabaseStaffAccount } from '@/lib/auth/supabase-provider';
import { sessionCookie, type StaffPrincipal } from '@/lib/auth/session';
import { DomainError } from '@/lib/domain/rules';
import { getAdapter } from '@/lib/data';
import { errorResponse } from '@/lib/server/respond';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { username?: unknown; name?: unknown; password?: unknown; phone?: unknown }
      | null;

    const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const phone = typeof body?.phone === 'string' ? body.phone.trim() : undefined;

    if (name.length < 2 || name.length > 80) {
      throw new DomainError('VALIDATION_ERROR', 'Enter your name (2 to 80 characters).', 400);
    }
    if (!username || username.length > 254) {
      throw new DomainError('VALIDATION_ERROR', 'Enter an email address or username.', 400);
    }
    if (password.length < 6) {
      throw new DomainError('VALIDATION_ERROR', 'Password must be at least 6 characters long.', 400);
    }
    if (password.length > 128) {
      throw new DomainError('VALIDATION_ERROR', 'Password must be 128 characters or fewer.', 400);
    }

    const adapter = await getAdapter();
    let account: StaffPrincipal;
    if (adapter.name === 'supabase') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username)) {
        throw new DomainError('VALIDATION_ERROR', 'Enter a valid email address.', 400);
      }
      const snapshot = await adapter.getSnapshot();
      if (snapshot.restaurant.setupCompleted) {
        throw new DomainError(
          'SIGNUP_CLOSED',
          'This workspace is already set up. Ask your administrator to create your staff account.',
          403,
        );
      }
      account = await createSupabaseStaffAccount({ email: username, name, password, phone });
    } else {
      const { createStaffAccount } = await import('@/lib/auth/accounts');
      account = await createStaffAccount({ username, name, password, phone });
    }
    const { token } = await issueStaffSession(account);

    const response = NextResponse.json(
      {
        ok: true,
        redirectTo: '/setup',
        session: {
          name: account.name,
          role: account.role,
          restaurantId: account.restaurantId,
        },
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    response.headers.append('Set-Cookie', sessionCookie(token));
    return response;
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  }
}
