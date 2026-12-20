import { NextResponse } from 'next/server';
import { claimCafe, claimRoutesAvailable } from '@/lib/claim/service';
import { issueStaffSession } from '@/lib/auth';
import { sessionCookie } from '@/lib/auth/session';
import { claimClientIp, claimClosedResponse } from '@/lib/claim/route-helpers';
import { DomainError } from '@/lib/domain/rules';
import { errorResponse } from '@/lib/server/respond';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    if (!(await claimRoutesAvailable())) return claimClosedResponse();
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) throw new DomainError('VALIDATION_ERROR', 'Enter your account details.', 400);

    const result = await claimCafe({
      token: body.token,
      name: body.name,
      phone: body.phone,
      email: body.email,
      password: body.password,
      confirmPassword: body.confirmPassword,
      doneForYou: body.doneForYou,
    }, claimClientIp(request));
    const { token } = await issueStaffSession({
      id: result.staffId,
      name: result.name,
      role: 'owner',
      restaurantId: result.restaurantId,
      accountStatus: 'active',
      mustChangePassword: result.mustChangePassword,
    });
    const response = NextResponse.json({
      ok: true,
      redirectTo: result.mustChangePassword ? '/account/password' : result.redirectTo,
      email: result.email,
      name: result.name,
      mustChangePassword: result.mustChangePassword,
      ...(result.temporaryPassword ? { temporaryPassword: result.temporaryPassword } : {}),
    }, { headers: { 'Cache-Control': 'no-store' } });
    response.headers.append('Set-Cookie', sessionCookie(token));
    return response;
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  }
}

export async function GET() {
  return (await claimRoutesAvailable())
    ? NextResponse.json(
        { ok: false, message: 'Use POST with verified claim details.' },
        { status: 405, headers: { 'Cache-Control': 'no-store', Allow: 'POST' } },
      )
    : claimClosedResponse();
}
