import { NextResponse } from 'next/server';
import { getStaffSession, revokeStaffSession } from '@/lib/auth';
import { changeStaffPassword } from '@/lib/auth/password-change';
import { resolvePostLoginRedirect } from '@/lib/auth/redirect';
import { requestCookie, SESSION_COOKIE, sessionCookie } from '@/lib/auth/session';
import { getAdapter } from '@/lib/data';
import { DomainError } from '@/lib/domain/rules';
import { errorResponse } from '@/lib/server/respond';

export const dynamic = 'force-dynamic';

/** Changes a staff password and lifts the temporary-password gate immediately. */
export async function POST(request: Request) {
  const previousToken = requestCookie(request, SESSION_COOKIE);
  try {
    const session = await getStaffSession(request);
    if (!session) {
      throw new DomainError('UNAUTHENTICATED', 'Sign in to change your password.', 401);
    }
    const body = (await request.json().catch(() => null)) as {
      newPassword?: unknown;
      confirmPassword?: unknown;
    } | null;
    const result = await changeStaffPassword(session.staffId, {
      newPassword: body?.newPassword,
      confirmPassword: body?.confirmPassword,
    });

    const snapshot = await (await getAdapter()).getSnapshot();
    const redirectTo = resolvePostLoginRedirect({
      role: result.principal.role,
      setupCompleted: snapshot.restaurant.setupCompleted,
      next: null,
    });

    if (previousToken) await revokeStaffSession(previousToken);
    const response = NextResponse.json(
      {
        ok: true,
        redirectTo,
        mustChangePassword: false,
        session: {
          name: result.principal.name,
          role: result.principal.role,
          restaurantId: result.principal.restaurantId,
        },
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    response.headers.append('Set-Cookie', sessionCookie(result.token));
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET() {
  return NextResponse.json(
    { ok: false, message: 'Use POST with your new password.' },
    { status: 405, headers: { 'Cache-Control': 'no-store', Allow: 'POST' } },
  );
}
