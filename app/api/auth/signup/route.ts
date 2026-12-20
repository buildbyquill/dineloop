import { NextResponse } from 'next/server';
import { issueStaffSession } from '@/lib/auth';
import { createStaffAccount } from '@/lib/auth/accounts';
import { sessionCookie } from '@/lib/auth/session';
import { DomainError } from '@/lib/domain/rules';
import { errorResponse } from '@/lib/server/respond';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { username?: unknown; name?: unknown; password?: unknown; phone?: unknown }
      | null;

    const username = typeof body?.username === 'string' ? body.username.trim() : '';
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const phone = typeof body?.phone === 'string' ? body.phone.trim() : undefined;

    if (!username || !name || !password) {
      throw new DomainError('VALIDATION_ERROR', 'Please fill in all required fields (Name, Email/Username, Password).', 400);
    }

    if (password.length < 6) {
      throw new DomainError('VALIDATION_ERROR', 'Password must be at least 6 characters long.', 400);
    }

    const account = await createStaffAccount({ username, name, password, phone });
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
