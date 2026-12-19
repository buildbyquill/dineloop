import { NextResponse } from 'next/server';
import { issueStaffSession } from '@/lib/auth';
import { claimRoutesAvailable, claimCafe } from '@/lib/claim/service';
import { claimClientIp, claimClosedResponse } from '@/lib/claim/route-helpers';
import { getDataRestaurantId } from '@/lib/data';
import { errorResponse } from '@/lib/server/respond';
import { sessionCookie } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

/** Creates the one owner account and permanently closes claim routes. */
export async function POST(request: Request) {
  try {
    if (!(await claimRoutesAvailable())) return claimClosedResponse();
    const body = (await request.json().catch(() => null)) as {
      token?: unknown;
      name?: unknown;
      phone?: unknown;
      email?: unknown;
      password?: unknown;
      confirmPassword?: unknown;
      doneForYou?: unknown;
    } | null;
    const result = await claimCafe(
      {
        token: typeof body?.token === 'string' ? body.token : '',
        name: body?.name,
        phone: body?.phone,
        email: body?.email,
        password: body?.password,
        confirmPassword: body?.confirmPassword,
        doneForYou: body?.doneForYou,
      },
      claimClientIp(request),
    );

    const { token } = await issueStaffSession({
      id: result.staffId,
      name: result.name,
      role: 'owner',
      restaurantId: getDataRestaurantId(),
      accountStatus: 'active',
    });
    const response = NextResponse.json(
      {
        ok: true,
        redirectTo: result.redirectTo,
        email: result.email,
        mustChangePassword: result.mustChangePassword,
        ...(result.temporaryPassword ? { temporaryPassword: result.temporaryPassword } : {}),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    response.headers.append('Set-Cookie', sessionCookie(token));
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET() {
  return (await claimRoutesAvailable())
    ? NextResponse.json(
        { ok: false, message: 'Use POST with owner details.' },
        { status: 405, headers: { 'Cache-Control': 'no-store', Allow: 'POST' } },
      )
    : claimClosedResponse();
}
