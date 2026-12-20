import { NextResponse } from 'next/server';
import { demoAuthEnabled, getStaffAuthMode, getStaffSession } from '@/lib/auth';
import { errorResponse } from '@/lib/server/respond';

export const dynamic = 'force-dynamic';

/** Describes the current staff session. Never returns credentials or restaurant secrets. */
export async function GET(request: Request) {
  try {
    const [session, demoMode, authMode] = await Promise.all([
      getStaffSession(request),
      demoAuthEnabled(),
      getStaffAuthMode(),
    ]);
    return NextResponse.json(
      {
        authenticated: Boolean(session),
        session: session
          ? {
              name: session.name,
              role: session.role,
              restaurantId: session.restaurantId,
              expiresAt: session.expiresAt,
              mustChangePassword: session.mustChangePassword,
            }
          : null,
        demoMode,
        authMode,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
