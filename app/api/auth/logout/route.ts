import { NextResponse } from 'next/server';
import { revokeStaffSession } from '@/lib/auth';
import { clearedSessionCookie, requestCookie, SESSION_COOKIE } from '@/lib/auth/session';
import { errorResponse } from '@/lib/server/respond';

export const dynamic = 'force-dynamic';

/** Ends the server-side session record and clears the cookie. */
export async function POST(request: Request) {
  const token = requestCookie(request, SESSION_COOKIE);
  try {
    if (token) await revokeStaffSession(token);
    const response = NextResponse.json(
      { ok: true, signedOut: Boolean(token) },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    response.headers.append('Set-Cookie', clearedSessionCookie());
    return response;
  } catch (error) {
    const response = errorResponse(error);
    response.headers.append('Set-Cookie', clearedSessionCookie());
    return response;
  }
}
